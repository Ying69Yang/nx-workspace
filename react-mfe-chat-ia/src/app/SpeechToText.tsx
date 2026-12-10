import React from 'react';
import { WHISPER_MODELS } from './stt.model';
import { useSpeechToText } from './useSpeechToText';

export interface SpeechToTextProps {
  onTranscript: (text: string, mode: 'replace' | 'append') => void;
  disabled?: boolean;
}

export const SpeechToText: React.FC<SpeechToTextProps> = ({
  onTranscript,
  disabled = false,
}) => {
  const {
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
  } = useSpeechToText({ onTranscript });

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

        {webSpeechAvailable ? (
          <button
            type="button"
            onClick={toggleSttEngine}
            disabled={isListening}
            className="underline text-gray-400 hover:text-indigo-600 transition disabled:opacity-50"
          >
            {sttEngine === 'webspeech'
              ? 'Web Speech API (activo) — cambiar a Whisper Local'
              : 'Whisper Local (activo) — cambiar a Web Speech API'}
          </button>
        ) : (
          <span className="text-amber-600 font-medium">
            Web Speech API no disponible — usando Whisper Local
          </span>
        )}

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
