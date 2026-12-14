import { useState, useRef, useEffect, useCallback } from 'react';
import type React from 'react';
import { createWelcomeMessage, type Message } from './chatIa.model';
import { CLOUD_MODELS, type CloudModelOption } from './cloudModels.model';
import { GEMINI_4_HYDROGEN_MODEL_ID, streamGeminiHydrogen } from './gemini.service';
import { NEMOTRON_3_ULTRA_MODEL_ID, streamNemotronUltra } from './openrouter.service';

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

    const createAssistantMessage = (content: string, id = (Date.now() + 1).toString()): Message => ({
      id,
      role: 'assistant',
      content,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      modelName,
    });

    const providers = {
      [GEMINI_4_HYDROGEN_MODEL_ID]: {
        providerLabel: 'Google AI Studio',
        stream: streamGeminiHydrogen,
      },
      [NEMOTRON_3_ULTRA_MODEL_ID]: {
        providerLabel: 'OpenRouter',
        stream: streamNemotronUltra,
      },
    } as const;

    const activeProvider =
      selectedModel?.id && selectedModel.id in providers
        ? providers[selectedModel.id as keyof typeof providers]
        : null;

    if (activeProvider) {
      if (!cloudApiKey.trim()) {
        setMessages((prev) => [
          ...prev,
          createAssistantMessage(
            `🔑 Configura tu API Key gratuita de ${activeProvider.providerLabel} en **Añadir API Key** para usar **${modelName}**.`
          ),
        ]);
        setIsTyping(false);
        return;
      }

      const assistantId = (Date.now() + 1).toString();
      let hasInsertedBubble = false;

      try {
        const finalText = await activeProvider.stream({
          apiKey: cloudApiKey,
          prompt: text,
          history: messages,
          onChunk: (accumulatedText) => {
            if (!hasInsertedBubble) {
              hasInsertedBubble = true;
              setMessages((prev) => [...prev, createAssistantMessage(accumulatedText, assistantId)]);
            } else {
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, content: accumulatedText } : m))
              );
            }
          },
        });

        if (!hasInsertedBubble) {
          setMessages((prev) => [...prev, createAssistantMessage(finalText, assistantId)]);
        }
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : `Error desconocido al conectar con ${modelName}.`;
        setMessages((prev) => [
          ...prev,
          createAssistantMessage(`⚠️ **Error en ${modelName}:** ${errorMsg}`),
        ]);
      } finally {
        setIsTyping(false);
      }
      return;
    }

    // Mock temporal para otros modelos (p. ej. OpenRouter)
    setTimeout(() => {
      const botResponse = `☁️ **[Respuesta simulada]**\nConsulta recibida para **${modelName}**.\n\nPronto integraremos la llamada con streaming a la API seleccionada ${cloudApiKey
          ? 'usando tu API Key guardada'
          : '(recuerda configurar tu API Key gratuita en los ajustes)'
        }.`;

      setMessages((prev) => [...prev, createAssistantMessage(botResponse)]);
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
