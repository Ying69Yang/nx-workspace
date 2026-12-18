export type CloudProviderId = 'google' | 'openrouter';

export interface CloudModelOption {
  id: string;
  name: string;
  descriptionKey: string;
  provider: CloudProviderId;
  badge?: string;
}

export type CloudApiKeys = Record<CloudProviderId, string>;

export const CLOUD_API_KEYS_STORAGE_KEY = 'chat_ia_cloud_api_keys';

/**
 * Modelos gratuitos en la nube a través de Google AI Studio y OpenRouter.
 */
export const CLOUD_MODELS: CloudModelOption[] = [
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    descriptionKey: 'chatIa:cloud.models.gemini4HydrogenDesc',
    provider: 'google',
    badge: 'Google AI Studio',
  },
  {
    id: 'nemotron-3-ultra',
    name: 'Nemotron 3 Ultra',
    descriptionKey: 'chatIa:cloud.models.nemotron3UltraDesc',
    provider: 'openrouter',
    badge: 'OpenRouter',
  },
];

export const loadCloudApiKeys = (): CloudApiKeys => {
  if (typeof window === 'undefined') {
    return { google: '', openrouter: '' };
  }
  try {
    const raw = localStorage.getItem(CLOUD_API_KEYS_STORAGE_KEY);
    if (!raw) return { google: '', openrouter: '' };
    const parsed = JSON.parse(raw) as Partial<CloudApiKeys>;
    return {
      google: parsed.google || '',
      openrouter: parsed.openrouter || '',
    };
  } catch {
    return { google: '', openrouter: '' };
  }
};

export const saveCloudApiKeys = (keys: CloudApiKeys): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CLOUD_API_KEYS_STORAGE_KEY, JSON.stringify(keys));
};
