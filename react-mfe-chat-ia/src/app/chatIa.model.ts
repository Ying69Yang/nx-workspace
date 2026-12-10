export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelName: string;
}

export interface ModelOption {
  id: string;
  name: string;
  description: string;
  badge?: string;
}

export const CLOUD_API_KEY_STORAGE_KEY = 'chat_ia_cloud_api_key';

export const CLOUD_MODELS: ModelOption[] = [
  {
    id: 'gemini-flash',
    name: 'Google Gemini 2.0 Flash',
    description: 'Multimodal, alta velocidad y tier gratuito generoso.',
    badge: 'Google AI Studio',
  },
  {
    id: 'deepseek-r1',
    name: 'DeepSeek R1',
    description: 'Modelo puntero de razonamiento paso a paso (Chain-of-Thought).',
    badge: 'OpenRouter / Groq',
  },
  {
    id: 'groq-llama',
    name: 'Llama 3.3 70B (Groq)',
    description: 'Inferencia ultrarrápida (~300 tokens/s) vía Groq Cloud.',
    badge: 'Groq Cloud',
  },
];

export const SUGGESTIONS: string[] = [
  '¿Cuál es la diferencia entre ejecutar una IA en el navegador y en la nube?',
  'Explícame cómo funciona WebGPU y WebAssembly',
  'Dame una idea de arquitectura para microfrontends con Native Federation',
  '¿Qué ventajas tiene el modelo DeepSeek R1 frente a otros?',
];

export const createWelcomeMessage = (modelName: string, reset = false): Message => ({
  id: 'welcome',
  role: 'assistant',
  content: reset
    ? 'Conversación reiniciada. ¿En qué te puedo ayudar?'
    : '¡Hola! Soy tu asistente de IA en la nube. Selecciona un modelo, configura tu API Key gratuita y empieza a chatear. También puedes dictarme tus mensajes con el botón 🎙️.',
  timestamp: 'Ahora',
  modelName,
});

export const loadCloudApiKey = (): string => {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(CLOUD_API_KEY_STORAGE_KEY) || '';
};

export const saveCloudApiKey = (key: string): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CLOUD_API_KEY_STORAGE_KEY, key);
};
