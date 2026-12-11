export interface CloudModelOption {
  id: string;
  name: string;
  description: string;
  badge?: string;
}

export const CLOUD_API_KEY_STORAGE_KEY = 'chat_ia_cloud_api_key';

/**
 * Modelos gratuitos en la nube a través de Google AI Studio y OpenRouter.
 */
export const CLOUD_MODELS: CloudModelOption[] = [
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    description: 'Modelo multimodal avanzado de Google con tier gratuito en Google AI Studio.',
    badge: 'Google AI Studio',
  },
  {
    id: 'nemotron-3-ultra',
    name: 'Nemotron 3 Ultra',
    description: 'Modelo de alto rendimiento y razonamiento disponible gratis vía OpenRouter.',
    badge: 'OpenRouter',
  },
];

export const loadCloudApiKey = (): string => {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(CLOUD_API_KEY_STORAGE_KEY) || '';
};

export const saveCloudApiKey = (key: string): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CLOUD_API_KEY_STORAGE_KEY, key);
};
