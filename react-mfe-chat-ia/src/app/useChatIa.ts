import { useState, useRef, useEffect } from 'react';
import type React from 'react';
import {
  CLOUD_MODELS,
  createWelcomeMessage,
  loadCloudApiKey,
  saveCloudApiKey,
  type Message,
} from './chatIa.model';

export const useChatIa = () => {
  const [cloudModel, setCloudModel] = useState<string>(CLOUD_MODELS[0].id);
  const [cloudApiKey, setCloudApiKey] = useState<string>(() => loadCloudApiKey());
  const [showSettings, setShowSettings] = useState<boolean>(false);

  const [messages, setMessages] = useState<Message[]>(() => [
    createWelcomeMessage(CLOUD_MODELS[0].name),
  ]);
  const [input, setInput] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const currentCloudModelObj = CLOUD_MODELS.find((m) => m.id === cloudModel);

  const handleSaveApiKey = (key: string) => {
    setCloudApiKey(key);
    saveCloudApiKey(key);
  };

  const handleTranscript = (text: string, mode: 'replace' | 'append') => {
    if (mode === 'append') {
      setInput((prev) => (prev ? `${prev} ${text}` : text));
    } else {
      setInput(text);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isTyping) return;

    const modelName = currentCloudModelObj?.name || 'Cloud AI';

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      modelName,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    // Mock temporal — aquí irá la llamada streaming a la API cloud
    setTimeout(() => {
      const botResponse = `☁️ **[Respuesta simulada]**\nConsulta recibida para **${modelName}**.\n\nPronto integraremos la llamada con streaming a la API seleccionada ${
        cloudApiKey
          ? 'usando tu API Key guardada'
          : '(recuerda configurar tu API Key gratuita en los ajustes)'
      }.`;

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: botResponse,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          modelName,
        },
      ]);
      setIsTyping(false);
    }, 1000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  const handleClearChat = () => {
    setMessages([createWelcomeMessage(currentCloudModelObj?.name || 'Cloud AI', true)]);
  };

  return {
    cloudModel,
    setCloudModel,
    cloudApiKey,
    showSettings,
    setShowSettings,
    messages,
    input,
    setInput,
    isTyping,
    messagesEndRef,
    currentCloudModelObj,
    handleSaveApiKey,
    handleTranscript,
    handleSendMessage,
    handleKeyDown,
    handleClearChat,
  };
};
