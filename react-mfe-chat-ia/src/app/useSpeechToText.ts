import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  AutomaticSpeechRecognitionPipeline,
  ProgressInfo,
} from '@huggingface/transformers';
import {
  WHISPER_MODELS,
  getSpeechRecognitionConstructor,
  hasWebSpeechAPI,
  type SpeechRecognitionError,
  type SpeechRecognitionEvent,
  type SpeechRecognitionInstance,
  type SttEngine,
} from './stt.model';

interface UseSpeechToTextOptions {
  onTranscript: (text: string, mode: 'replace' | 'append') => void;
}

export const useSpeechToText = ({ onTranscript }: UseSpeechToTextOptions) => {
  const { t, i18n } = useTranslation(['chatIa']);
  const webSpeechAvailable = hasWebSpeechAPI();

  // Si el navegador no expone Web Speech API, usar Whisper por defecto (carga bajo demanda)
  const [sttEngine, setSttEngine] = useState<SttEngine>(() =>
    webSpeechAvailable ? 'webspeech' : 'whisper'
  );
  const [isListening, setIsListening] = useState<boolean>(false);
  const [whisperLoading, setWhisperLoading] = useState<boolean>(false);
  const [whisperProgress, setWhisperProgress] = useState<number>(0);
  const [whisperStatusText, setWhisperStatusText] = useState<string>('');
  const [whisperModel, setWhisperModel] = useState<string>(WHISPER_MODELS[0].id);
  const [whisperReady, setWhisperReady] = useState<boolean>(false);
  const [whisperError, setWhisperError] = useState<string | null>(null);

  const whisperPipelineRef = useRef<AutomaticSpeechRecognitionPipeline | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Si el usuario cambia de modelo Whisper, resetear el pipeline cargado
  useEffect(() => {
    if (whisperPipelineRef.current) {
      void whisperPipelineRef.current.dispose();
      whisperPipelineRef.current = null;
    }
    setWhisperReady(false);
    setWhisperProgress(0);
    setWhisperError(null);
  }, [whisperModel]);

  // Limpiar recursos al desmontar
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (whisperPipelineRef.current) {
        void whisperPipelineRef.current.dispose();
        whisperPipelineRef.current = null;
      }
    };
  }, []);

  const handleLoadWhisper = async () => {
    setWhisperLoading(true);
    setWhisperProgress(0);
    setWhisperStatusText(t('chatIa:stt.startingDownload'));
    setWhisperError(null);
    const selectedWhisper = WHISPER_MODELS.find((m) => m.id === whisperModel);
    if (!selectedWhisper) {
      setWhisperError(t('chatIa:stt.modelNotFound'));
      setWhisperLoading(false);
      return;
    }
    try {
      const { pipeline, env } = await import('@huggingface/transformers');
      env.allowLocalModels = false;

      const pipe = await pipeline(
        'automatic-speech-recognition',
        selectedWhisper.id,
        {
          progress_callback: (p: ProgressInfo) => {
            if ('progress' in p && typeof p.progress === 'number') {
              setWhisperProgress(Math.round(p.progress));
              setWhisperStatusText(
                'file' in p && p.file
                  ? t('chatIa:stt.downloadingFile', { file: p.file })
                  : t('chatIa:stt.loadingModel', { name: selectedWhisper.name })
              );
            }
          },
        }
      );
      whisperPipelineRef.current = pipe;
      setWhisperReady(true);
      setWhisperLoading(false);
      setWhisperStatusText(t('chatIa:stt.modelReady', { name: selectedWhisper.name }));
    } catch (err) {
      console.error('Error cargando Whisper:', err);
      const message =
        err instanceof Error
          ? err.message
          : t('chatIa:stt.downloadError');
      setWhisperError(message);
      setWhisperLoading(false);
    }
  };

  const toggleSttEngine = () => {
    setSttEngine((prev) => (prev === 'webspeech' ? 'whisper' : 'webspeech'));
  };

  const handleMicToggle = async () => {
    // Detener si ya está escuchando
    if (isListening) {
      if (sttEngine === 'webspeech' && recognitionRef.current) {
        recognitionRef.current.stop();
      } else if (sttEngine === 'whisper' && mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    if (sttEngine === 'webspeech') {
      const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
      if (!SpeechRecognitionCtor) {
        setWhisperError(t('chatIa:stt.webSpeechNotSupported'));
        setIsListening(false);
        return;
      }
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = i18n.language.startsWith('es') ? 'es-ES' : 'en-US';
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        onTranscript(transcript, 'replace');
      };
      recognition.onerror = (e: SpeechRecognitionError) => {
        console.error('Web Speech error:', e.error);
        setIsListening(false);
      };
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } else {
      // Whisper: primero asegurarse de que esté cargado
      if (!whisperReady) {
        await handleLoadWhisper();
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioChunksRef.current = [];

        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };
        recorder.onstop = async () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const audioUrl = URL.createObjectURL(blob);
          try {
            const pipelineFn = whisperPipelineRef.current;
            if (!pipelineFn) {
              throw new Error(t('chatIa:stt.pipelineNotInitialized'));
            }
            const result = await pipelineFn(audioUrl, {
              language: i18n.language.startsWith('es') ? 'spanish' : 'english',
              task: 'transcribe',
            });
            const text = Array.isArray(result)
              ? result.map((r) => r.text).join(' ').trim()
              : (result?.text || '').trim();
            if (text) {
              onTranscript(text, 'append');
            }
          } catch (err) {
            console.error('Error en transcripción Whisper:', err);
            setWhisperError(t('chatIa:stt.transcribeError'));
          } finally {
            URL.revokeObjectURL(audioUrl);
            stream.getTracks().forEach((t) => t.stop());
          }
        };

        mediaRecorderRef.current = recorder;
        recorder.start();
        setIsListening(true);
      } catch (err) {
        console.error('Error accediendo al micrófono:', err);
        setWhisperError(t('chatIa:stt.micAccessError'));
      }
    }
  };

  const selectedWhisperModel = WHISPER_MODELS.find((m) => m.id === whisperModel);

  return {
    webSpeechAvailable,
    sttEngine,
    isListening,
    whisperLoading,
    whisperProgress,
    whisperStatusText,
    whisperModel,
    setWhisperModel,
    whisperReady,
    whisperError,
    selectedWhisperModel,
    toggleSttEngine,
    handleLoadWhisper,
    handleMicToggle,
  };
};
