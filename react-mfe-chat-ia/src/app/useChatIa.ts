import { useState, useRef, useEffect, useCallback } from 'react';
import type React from 'react';
import { createWelcomeMessage, type Message } from './chatIa.model';
import { CLOUD_MODELS, type CloudModelOption } from './cloudModels.model';

export const useChatIa = () => {
  const [selectedModel, setSelectedModel] = useState<CloudModelOption>(CLOUD_MODELS[0]);
  const [cloudApiKey, setCloudApiKey] = useState<string>('');

  const [messages, setMessages] = useState<Message[]>(() => [
    createWelcomeMessage(CLOUD_MODELS[0].name),
  ]);
  const [input, setInput] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleModelChange = useCallback((model: CloudModelOption) => {
    setSelectedModel(model);
  }, []);

  const handleApiKeyChange = useCallback((apiKey: string) => {
    setCloudApiKey(apiKey);
  }, []);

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

    const modelName = selectedModel?.name || 'Cloud AI';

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
    setMessages([createWelcomeMessage(selectedModel?.name || 'Cloud AI', true)]);
  };

  return {
    messages,
    input,
    setInput,
    isTyping,
    messagesEndRef,
    handleModelChange,
    handleApiKeyChange,
    handleTranscript,
    handleSendMessage,
    handleKeyDown,
    handleClearChat,
  };
};
