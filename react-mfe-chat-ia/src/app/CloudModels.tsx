import React from 'react';
import {
  CLOUD_MODELS,
  type CloudModelOption,
  type CloudProviderId,
} from './cloudModels.model';
import { useCloudModels } from './useCloudModels';

export interface CloudModelsProps {
  onModelChange?: (model: CloudModelOption) => void;
  onApiKeyChange?: (apiKey: string) => void;
}

const API_KEY_PROVIDERS: Array<{
  provider: CloudProviderId;
  label: string;
  placeholder: string;
  linkUrl: string;
  linkText: string;
}> = [
  {
    provider: 'google',
    label: '🔑 Google AI Studio (Gemini 4 Hydrogen)',
    placeholder: 'Pega aquí tu API Key de Google AI Studio...',
    linkUrl: 'https://aistudio.google.com/',
    linkText: 'aistudio.google.com',
  },
  {
    provider: 'openrouter',
    label: '🌐 OpenRouter (Nemotron 3 Ultra)',
    placeholder: 'Pega aquí tu API Key de OpenRouter...',
    linkUrl: 'https://openrouter.ai/keys',
    linkText: 'openrouter.ai/keys',
  },
];

export const CloudModels: React.FC<CloudModelsProps> = ({
  onModelChange,
  onApiKeyChange,
}) => {
  const {
    cloudModel,
    cloudApiKeys,
    activeApiKey,
    showSettings,
    setShowSettings,
    currentCloudModelObj,
    handleSelectModel,
    handleSaveApiKey,
  } = useCloudModels({ onModelChange, onApiKeyChange });

  const activeProviderConfig =
    API_KEY_PROVIDERS.find(
      (item) => item.provider === currentCloudModelObj.provider
    ) || API_KEY_PROVIDERS[0];

  return (
    <div className="space-y-3">
      {/* Selector de modelo + botón API Key */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={cloudModel}
          onChange={(e) => handleSelectModel(e.target.value)}
          aria-label="Seleccionar modelo IA gratuito en la nube"
          className="bg-white border border-gray-300 text-gray-800 text-xs font-medium rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        >
          {CLOUD_MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setShowSettings(!showSettings)}
          className={`p-2 rounded-lg border text-xs font-medium transition flex items-center gap-1.5 ${
            activeApiKey.trim()
              ? 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
              : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
          }`}
          title="Configurar API Keys"
        >
          <span>⚙️</span>
          <span>{activeApiKey.trim() ? 'Key configurada' : 'Añadir API Key'}</span>
        </button>
      </div>

      {/* Banner modelo activo */}
      <div className="text-xs flex flex-wrap items-center gap-2 text-gray-500 bg-white/60 px-3 py-1.5 rounded-lg border border-gray-200/60">
        <span className="text-blue-600 font-semibold">⚡ Máxima Potencia</span>
        <span>•</span>
        <span>Servidores cloud gratuitos ({currentCloudModelObj.badge})</span>
        <span>•</span>
        <span className="text-gray-400">{currentCloudModelObj.description}</span>
      </div>

      {/* Panel API Keys */}
      {showSettings && (
        <div className="p-4 bg-white border border-indigo-100 rounded-xl shadow-sm text-xs space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-gray-900 text-sm">
              Configuración de API Keys (BYOK)
            </h4>
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="text-gray-400 hover:text-gray-600 text-sm"
            >
              ✕
            </button>
          </div>
          <p className="text-gray-600">
            Tus API keys se guardan exclusivamente en el{' '}
            <code className="bg-gray-100 px-1 py-0.5 rounded">localStorage</code>{' '}
            de tu navegador y nunca viajan a servidores intermedios.
          </p>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-gray-600">
              <span className="font-semibold">{activeProviderConfig.label}</span>
              <a
                href={activeProviderConfig.linkUrl}
                target="_blank"
                rel="noreferrer"
                className="text-indigo-600 underline"
              >
                Obtener gratis en {activeProviderConfig.linkText}
              </a>
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                placeholder={activeProviderConfig.placeholder}
                value={cloudApiKeys[activeProviderConfig.provider]}
                onChange={(e) =>
                  handleSaveApiKey(activeProviderConfig.provider, e.target.value)
                }
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
