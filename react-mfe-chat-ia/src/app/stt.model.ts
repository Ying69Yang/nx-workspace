export type SttEngine = 'webspeech' | 'whisper';

export interface WhisperModel {
  id: string;
  name: string;
  description: string;
  size: string;
  recommended: 'mobile' | 'desktop';
}

export const WHISPER_MODELS: WhisperModel[] = [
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
export interface SpeechRecognitionStatic {
  new (): SpeechRecognitionInstance;
}

export interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionError) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

export interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

export interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

export interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

export interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionError {
  error: string;
  message?: string;
}

export const hasWebSpeechAPI = (): boolean =>
  typeof window !== 'undefined' &&
  ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

export const getSpeechRecognitionConstructor = ():
  | SpeechRecognitionStatic
  | undefined => {
  if (typeof window === 'undefined') return undefined;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionStatic;
    webkitSpeechRecognition?: SpeechRecognitionStatic;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition;
};
