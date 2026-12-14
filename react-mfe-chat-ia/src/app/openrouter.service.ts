import type { Message } from './chatIa.model';

export const NEMOTRON_3_ULTRA_MODEL_ID = 'nemotron-3-ultra';
const OPENROUTER_NEMOTRON_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

interface OpenRouterMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface OpenRouterStreamChunk {
  choices?: Array<{
    delta?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
  };
}

export interface OpenRouterRequestOptions {
  apiKey: string;
  prompt: string;
  history?: Message[];
  model?: string;
  onChunk?: (accumulatedText: string) => void;
  signal?: AbortSignal;
}

const mapHistoryToOpenRouterMessages = (
  history: Message[],
  prompt: string
): OpenRouterMessage[] => {
  const messages: OpenRouterMessage[] = history
    .filter((msg) => msg.id !== 'welcome' && msg.content.trim().length > 0)
    .map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

  messages.push({
    role: 'user',
    content: prompt,
  });

  return messages;
};

/**
 * Envía una consulta en streaming al modelo Nemotron 3 Ultra usando la API de OpenRouter.
 */
export const streamNemotronUltra = async ({
  apiKey,
  prompt,
  history = [],
  model = OPENROUTER_NEMOTRON_MODEL,
  onChunk,
  signal,
}: OpenRouterRequestOptions): Promise<string> => {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('Falta la API Key de OpenRouter.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cleanKey}`,
    'X-Title': 'Chat IA Multi-Motor',
  };

  if (typeof window !== 'undefined' && window.location?.origin) {
    headers['HTTP-Referer'] = window.location.origin;
  }

  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: mapHistoryToOpenRouterMessages(history, prompt),
      stream: true,
    }),
    signal,
  });

  if (!response.ok) {
    let errorMessage = `Error HTTP ${response.status}`;
    try {
      const errData = (await response.json()) as OpenRouterStreamChunk;
      if (errData.error?.message) {
        errorMessage = errData.error.message;
      }
    } catch {
      // Ignorar si el cuerpo de error no es JSON válido
    }
    throw new Error(errorMessage);
  }

  if (!response.body) {
    throw new Error('La respuesta del servidor no incluye stream de datos.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let accumulatedText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;

      const jsonStr = line.slice(5).trim();
      if (!jsonStr || jsonStr === '[DONE]') continue;

      try {
        const parsed = JSON.parse(jsonStr) as OpenRouterStreamChunk;
        const delta = parsed.choices?.[0]?.delta?.content ?? '';
        if (delta) {
          accumulatedText += delta;
          onChunk?.(accumulatedText);
        }
      } catch {
        // Ignorar fragmentos JSON incompletos
      }
    }
  }

  return accumulatedText || 'No se recibió contenido en la respuesta de Nemotron 3 Ultra.';
};
