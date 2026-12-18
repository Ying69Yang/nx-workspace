import React from 'react';
import { useTranslation } from 'react-i18next';
import { useChatIa } from './useChatIa';
import { CloudModels } from './CloudModels';
import { SpeechToText } from './SpeechToText';

export const ChatIaComponent: React.FC = () => {
  const { t } = useTranslation(['chatIa', 'common']);
  const suggestions = t('chatIa:suggestions', { returnObjects: true }) as string[];
  const {
    messages,
    input,
    setInput,
    isTyping,
    messagesEndRef,
    handleModelChange,
    handleApiKeyChange,
    handleTranscript,
    handleSendMessage,
    handleKeyDown,
    handleClearChat,
  } = useChatIa();

  return (
    <div className="flex flex-col bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden min-h-[640px] max-h-[820px]">
      {/* ── 1. Header ─────────────────────────────────────────────────────────── */}
      <div className="p-4 bg-gray-50/80 border-b border-gray-200 backdrop-blur-sm space-y-3">
        {/* Título + badge */}
        <div className="flex items-center gap-2">
          <span className="text-xl">☁️</span>
          <div>
            <h2 className="text-sm font-bold text-gray-800">{t('chatIa:title')}</h2>
            <p className="text-[11px] text-gray-500">{t('chatIa:subtitle')}</p>
          </div>
        </div>

        {/* Componente hijo CloudModels (Selector de modelos gratuitos + API Key) */}
        <CloudModels
          onModelChange={handleModelChange}
          onApiKeyChange={handleApiKeyChange}
        />
      </div>

      {/* ── 2. Área de mensajes ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-gradient-to-b from-gray-50/30 to-white">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-sm shadow-sm ${isUser
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'bg-blue-600 text-white'
                  }`}
              >
                {isUser ? t('chatIa:you') : '☁️'}
              </div>

              {/* Burbuja */}
              <div className="flex flex-col gap-1">
                <div
                  className={`flex items-center gap-2 text-[11px] text-gray-400 ${isUser ? 'justify-end' : ''
                    }`}
                >
                  {!isUser && (
                    <span className="font-semibold text-gray-700">
                      {msg.modelName}
                    </span>
                  )}
                  <span>{msg.timestamp}</span>
                </div>

                <div
                  className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap shadow-sm ${isUser
                    ? 'bg-indigo-600 text-white rounded-tr-none'
                    : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'
                    }`}
                >
                  {msg.content}
                </div>
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex gap-3 max-w-xl mr-auto items-center">
            <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-xs animate-pulse">
              💭
            </div>
            <div className="bg-white border border-gray-200 px-4 py-2.5 rounded-2xl rounded-tl-none text-xs text-gray-500 flex items-center gap-2 shadow-sm">
              <span className="inline-block w-2 h-2 rounded-full bg-indigo-500 animate-bounce" />
              <span className="inline-block w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.2s]" />
              <span className="inline-block w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.4s]" />
              <span className="ml-1 text-gray-400 font-medium">{t('chatIa:generating')}</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Sugerencias rápidas */}
      {messages.length <= 2 && (
        <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 flex items-center gap-2 overflow-x-auto text-xs no-scrollbar">
          <span className="text-gray-400 font-medium whitespace-nowrap">
            {t('chatIa:suggestionsLabel')}
          </span>
          {Array.isArray(suggestions) && suggestions.map((s, idx) => (
            <button
              key={idx}
              onClick={() => void handleSendMessage(s)}
              className="bg-white hover:bg-gray-100 text-gray-600 border border-gray-200 px-3 py-1 rounded-full whitespace-nowrap transition shadow-2xs"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* ── 3. Input de texto y controles ─────────────────────────────────────── */}
      <div className="p-4 bg-white border-t border-gray-200">
        <div className="flex items-end gap-2 bg-gray-50 border border-gray-300 rounded-xl p-2 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-transparent transition">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('chatIa:inputPlaceholder')}
            rows={1}
            className="flex-1 bg-transparent border-0 focus:outline-none resize-none text-sm text-gray-900 max-h-32 px-2 py-1 placeholder-gray-400"
          />

          {/* Botón enviar */}
          <button
            onClick={() => void handleSendMessage()}
            disabled={!input.trim() || isTyping}
            className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white rounded-lg transition shadow-sm shrink-0 flex items-center justify-center"
            title={t('chatIa:sendTooltip')}
          >
            <svg className="w-4 h-4 transform rotate-90" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
            </svg>
          </button>
        </div>

        {/* Footer: atajos + limpiar */}
        <div className="mt-2 flex items-center justify-between text-[11px] text-gray-400 px-1">
          <span>
            {t('chatIa:pressKey')}{' '}
            <kbd className="bg-gray-100 border border-gray-300 rounded px-1 py-0.5 font-mono text-[10px]">
              Enter ↵
            </kbd>{' '}
            {t('chatIa:toSend')}{' '}
            <kbd className="bg-gray-100 border border-gray-300 rounded px-1 py-0.5 font-mono text-[10px]">
              Shift+Enter
            </kbd>{' '}
            {t('chatIa:forNewline')}
          </span>
          {messages.length > 1 && (
            <button
              onClick={handleClearChat}
              className="hover:text-red-500 transition"
            >
              {t('chatIa:clearChat')}
            </button>
          )}
        </div>

        {/* Componente hijo STT (Web Speech API / Whisper) */}
        <SpeechToText onTranscript={handleTranscript} disabled={isTyping} />
      </div>
    </div>
  );
};

export default ChatIaComponent;
