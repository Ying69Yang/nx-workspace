export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelName: string;
}

export const SUGGESTIONS: string[] = [
  '¿Cuál es la diferencia entre ejecutar una IA en el navegador y en la nube?',
  'Explícame cómo funciona WebGPU y WebAssembly',
  'Dame una idea de arquitectura para microfrontends con Native Federation',
  '¿Qué diferencias hay entre Gemini 4 Hydrogen y Nemotron 3 Ultra?',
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
