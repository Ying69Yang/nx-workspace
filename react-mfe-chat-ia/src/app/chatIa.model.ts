export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelName: string;
}

export const createWelcomeMessage = (
  modelName: string,
  content: string,
  timestamp: string
): Message => ({
  id: 'welcome',
  role: 'assistant',
  content,
  timestamp,
  modelName,
});
