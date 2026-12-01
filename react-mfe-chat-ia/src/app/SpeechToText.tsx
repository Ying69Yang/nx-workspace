import React, { useState, useRef, useEffect } from 'react';
import type { AutomaticSpeechRecognitionPipeline, ProgressInfo } from '@huggingface/transformers';

type SttEngine = 'webspeech' | 'whisper';

interface WhisperModel {
  id: string;
  name: string;
  description: string;
  size: string;
  recommended: 'mobile' | 'desktop';
}

const WHISPER_MODELS: WhisperModel[] = [
  {
    id: 'onnx-community/whisper-base',
    name: 'Whisper Base',
    description: 'Ligero y rápido, ideal para smartphones y equipos con poca RAM.',
    size: '~74 MB',
    recommended: 'mobile',
  },
  {
    id: 'onnx-community/whisper-large-v3-turbo',
    name: 'Whisper Large v3 Turbo',
    description: 'Alta precisión con velocidad optimizada, ideal para computadoras.',
    size: '~809 MB',
    recommended: 'desktop',
  },
];

// Tipos mínimos para Web Speech API (no siempre presentes en lib.dom)
interface SpeechRecognitionStatic {
  new (): SpeechRecognition;
}

interface SpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionError) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionError {
  error: string;
  message?: string;
}

// Detectar si el navegador soporta Web Speech API
const hasWebSpeechAPI = (): boolean =>
  typeof window !== 'undefined' &&
  ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

export interface SpeechToTextProps {
  onTranscript: (text: string, mode: 'replace' | 'append') => void;
  disabled?: boolean;
}

export const SpeechToText: React.FC<SpeechToTextProps> = ({
  onTranscript,
  disabled = false,
}) => {
  // Firefox no tiene Web Speech API → Whisper por defecto y descarga automática
  const [sttEngine, setSttEngine] = useState<SttEngine>(() =>
    hasWebSpeechAPI() ? 'webspeech' : 'whisper'
  );
  const [isListening, setIsListening] = useState<boolean>(false);
  const [whisperLoading, setWhisperLoading] = useState<boolean>(false);
  const [whisperProgress, setWhisperProgress] = useState<number>(0);
  const [whisperStatusText, setWhisperStatusText] = useState<string>('');
  const [whisperModel, setWhisperModel] = useState<string>(WHISPER_MODELS[0].id);
  const [whisperReady, setWhisperReady] = useState<boolean>(false);
  const [whisperError, setWhisperError] = useState<string | null>(null);

  const whisperPipelineRef = useRef<AutomaticSpeechRecognitionPipeline | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // ─── Carga Whisper via @huggingface/transformers ─────────────────────────────
  const handleLoadWhisper = async () => {
    setWhisperLoading(true);
    setWhisperProgress(0);
    setWhisperStatusText('Iniciando descarga de Whisper...');
    setWhisperError(null);
    const selectedWhisper = WHISPER_MODELS.find((m) => m.id === whisperModel);
    if (!selectedWhisper) {
      setWhisperError('Modelo Whisper no encontrado.');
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
                  ? `Descargando ${p.file}...`
                  : `Cargando ${selectedWhisper.name}...`
              );
            }
          },
        }
      );
      whisperPipelineRef.current = pipe;
      setWhisperReady(true);
      setWhisperLoading(false);
      setWhisperStatusText(`${selectedWhisper.name} listo`);
    } catch (err) {
      console.error('Error cargando Whisper:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'Error al descargar Whisper. Comprueba la conexión.';
      setWhisperError(message);
      setWhisperLoading(false);
    }
  };

  const loadWhisperRef = useRef(handleLoadWhisper);
  loadWhisperRef.current = handleLoadWhisper;

  // Auto-cargar Whisper en Firefox (no tiene Web Speech API)
  useEffect(() => {
    if (!hasWebSpeechAPI() && !whisperReady && !whisperLoading && !whisperError) {
      loadWhisperRef.current();
    }
  }, [whisperReady, whisperLoading, whisperError]);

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

  // ─── Control del micrófono (unificado Web Speech API + Whisper) ──────────────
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
      const SpeechRecognitionCtor =
        typeof window !== 'undefined' &&
        ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
          ? ((window as unknown as {
              SpeechRecognition?: SpeechRecognitionStatic;
              webkitSpeechRecognition?: SpeechRecognitionStatic;
            }).SpeechRecognition ??
              (window as unknown as {
                webkitSpeechRecognition?: SpeechRecognitionStatic;
              }).webkitSpeechRecognition)
          : undefined;
      if (!SpeechRecognitionCtor) {
        setWhisperError('Web Speech API no está disponible en este navegador.');
        setIsListening(false);
        return;
      }
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'es-ES';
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
              throw new Error('Pipeline de Whisper no está inicializado.');
            }
            const result = await pipelineFn(audioUrl, {
              language: 'spanish',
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
            setWhisperError('Error al transcribir el audio con Whisper.');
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
        setWhisperError(
          'No se pudo acceder al micrófono. Comprueba los permisos del navegador.'
        );
      }
    }
  };

  const selectedWhisperModel = WHISPER_MODELS.find((m) => m.id === whisperModel);

  return (
    <div className="mt-2 space-y-2">
      {/* Barra de progreso Whisper */}
      {whisperLoading && (
        <div className="p-2.5 bg-violet-50 border border-violet-200 text-violet-900 text-xs rounded-xl space-y-1.5">
          <div className="flex justify-between items-center font-medium">
            <span className="truncate pr-2">
              🎙️ {whisperStatusText || `Descargando ${selectedWhisperModel?.name}...`}
            </span>
            <span className="font-bold shrink-0">{whisperProgress}%</span>
          </div>
          <div className="w-full bg-violet-200/80 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-violet-500 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${whisperProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Controles STT: botón micrófono + motor + modelo Whisper + estado */}
      <div className="flex items-center gap-2 px-1 text-[11px] text-gray-500 flex-wrap">
        <button
          type="button"
          onClick={handleMicToggle}
          disabled={disabled || (sttEngine === 'whisper' && whisperLoading)}
          title={
            isListening
              ? 'Detener dictado'
              : sttEngine === 'whisper' && whisperLoading
                ? `Cargando Whisper ${whisperProgress}%...`
                : 'Dictar por voz'
          }
          className={`px-2.5 py-1 rounded-lg transition shadow-2xs flex items-center gap-1.5 font-medium ${
            isListening
              ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse'
              : disabled || (sttEngine === 'whisper' && whisperLoading)
                ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
          }`}
        >
          <span>{isListening ? '⏹️' : '🎙️'}</span>
          <span>{isListening ? 'Detener' : 'Dictar'}</span>
        </button>

        {hasWebSpeechAPI() ? (
          /* Chrome / Edge / Safari: alternar entre Web Speech y Whisper */
          <button
            type="button"
            onClick={() =>
              setSttEngine(sttEngine === 'webspeech' ? 'whisper' : 'webspeech')
            }
            disabled={isListening}
            className="underline text-gray-400 hover:text-indigo-600 transition disabled:opacity-50"
          >
            {sttEngine === 'webspeech'
              ? 'Web Speech API (activo) — cambiar a Whisper Local'
              : 'Whisper Local (activo) — cambiar a Web Speech API'}
          </button>
        ) : (
          /* Firefox: Whisper obligatorio */
          <span className="text-amber-600 font-medium">
            Firefox detectado — usando Whisper Local automáticamente
          </span>
        )}

        {/* Selector de modelo Whisper (visible cuando Whisper está activo) */}
        {sttEngine === 'whisper' && (
          <select
            value={whisperModel}
            onChange={(e) => setWhisperModel(e.target.value)}
            disabled={whisperLoading || isListening}
            className="bg-white border border-gray-200 text-gray-600 rounded-md px-1.5 py-0.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-indigo-400 disabled:opacity-50"
          >
            {WHISPER_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.size}) — {m.recommended === 'mobile' ? '📱 Móvil' : '💻 PC'}
              </option>
            ))}
          </select>
        )}

        {sttEngine === 'whisper' && !whisperReady && !whisperLoading && (
          <button
            type="button"
            onClick={handleLoadWhisper}
            className="underline text-indigo-500 hover:text-indigo-700 transition"
          >
            Cargar {selectedWhisperModel?.name} ({selectedWhisperModel?.size})
          </button>
        )}
        {sttEngine === 'whisper' && whisperLoading && (
          <span className="text-violet-600">{whisperProgress}% cargando...</span>
        )}
        {sttEngine === 'whisper' && whisperReady && (
          <span className="text-emerald-600 font-medium">
            ✓ {selectedWhisperModel?.name} listo
          </span>
        )}
        {whisperError && (
          <span className="text-red-500">⚠️ {whisperError}</span>
        )}
        {isListening && (
          <span className="text-red-500 font-medium animate-pulse">
            ● Escuchando...
          </span>
        )}
      </div>
    </div>
  );
};

export default SpeechToText;
