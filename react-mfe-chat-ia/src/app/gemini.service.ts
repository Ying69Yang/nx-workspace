import type { Message } from './chatIa.model';

export const GEMINI_4_HYDROGEN_MODEL_ID = 'gemini-4-hydrogen';
const GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

interface GeminiContentPart {
  text?: string;
}

interface GeminiContent {
  role: 'user' | 'model';
  parts: GeminiContentPart[];
}

interface GeminiStreamChunk {
  candidates?: Array<{
    content?: {
      parts?: GeminiContentPart[];
    };
  }>;
  error?: {
    message?: string;
    status?: string;
  };
}

export interface GeminiRequestOptions {
  apiKey: string;
  prompt: string;
  history?: Message[];
  modelId?: string;
  onChunk?: (accumulatedText: string) => void;
  signal?: AbortSignal;
}

const mapHistoryToGeminiContents = (history: Message[], prompt: string): GeminiContent[] => {
  const contents: GeminiContent[] = history
    .filter((msg) => msg.id !== 'welcome' && msg.content.trim().length > 0)
    .map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    }));

  contents.push({
    role: 'user',
    parts: [{ text: prompt }],
  });

  return contents;
};

/**
 * Envía una consulta en streaming al modelo Gemini 4 Hydrogen usando la API de Google AI Studio.
 */
export const streamGeminiHydrogen = async ({
  apiKey,
  prompt,
  history = [],
  modelId = GEMINI_4_HYDROGEN_MODEL_ID,
  onChunk,
  signal,
}: GeminiRequestOptions): Promise<string> => {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('Falta la API Key de Google AI Studio.');
  }

  const endpoint = `${GEMINI_API_BASE_URL}/${encodeURIComponent(modelId)}:streamGenerateContent?alt=sse`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleanKey,
    },
    body: JSON.stringify({
      contents: mapHistoryToGeminiContents(history, prompt),
    }),
    signal,
  });

  if (!response.ok) {
    let errorMessage = `Error HTTP ${response.status}`;
    try {
      const errData = (await response.json()) as GeminiStreamChunk;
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
        const parsed = JSON.parse(jsonStr) as GeminiStreamChunk;
        const parts = parsed.candidates?.[0]?.content?.parts ?? [];
        const delta = parts.map((p) => p.text ?? '').join('');
        if (delta) {
          accumulatedText += delta;
          onChunk?.(accumulatedText);
        }
      } catch {
        // Ignorar fragmentos JSON incompletos
      }
    }
  }

  return accumulatedText || 'No se recibió contenido en la respuesta de Gemini.';
};
