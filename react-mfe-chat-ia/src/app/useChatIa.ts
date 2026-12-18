import { useState, useRef, useEffect, useCallback } from 'react';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { createWelcomeMessage, type Message } from './chatIa.model';
import { CLOUD_MODELS, type CloudModelOption } from './cloudModels.model';
import { GEMINI_4_HYDROGEN_MODEL_ID, streamGeminiHydrogen } from './gemini.service';
import { NEMOTRON_3_ULTRA_MODEL_ID, streamNemotronUltra } from './openrouter.service';

export const useChatIa = () => {
  const { t, i18n } = useTranslation(['chatIa']);
  const [selectedModel, setSelectedModel] = useState<CloudModelOption>(CLOUD_MODELS[0]);
  const [cloudApiKey, setCloudApiKey] = useState<string>('');
  const [isReset, setIsReset] = useState<boolean>(false);

  const [messages, setMessages] = useState<Message[]>(() => [
    createWelcomeMessage(
      CLOUD_MODELS[0].name,
      t('chatIa:welcomeMessage'),
      t('chatIa:now')
    ),
  ]);
  const [input, setInput] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [
          createWelcomeMessage(
            prev[0].modelName,
            t(isReset ? 'chatIa:resetMessage' : 'chatIa:welcomeMessage'),
            t('chatIa:now')
          ),
        ];
      }
      return prev;
    });
  }, [i18n.language, isReset, t]);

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
            t('chatIa:missingApiKey', {
              provider: activeProvider.providerLabel,
              model: modelName,
            })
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
          error instanceof Error
            ? error.message
            : t('chatIa:unknownError', { model: modelName });
        setMessages((prev) => [
          ...prev,
          createAssistantMessage(
            t('chatIa:modelError', { model: modelName, error: errorMsg })
          ),
        ]);
      } finally {
        setIsTyping(false);
      }
      return;
    }

    // Mock temporal para otros modelos (p. ej. OpenRouter)
    setTimeout(() => {
      const botResponse = cloudApiKey
        ? t('chatIa:mockResponseWithKey', { model: modelName })
        : t('chatIa:mockResponseWithoutKey', { model: modelName });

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
    setIsReset(true);
    setMessages([
      createWelcomeMessage(
        selectedModel?.name || 'Cloud AI',
        t('chatIa:resetMessage'),
        t('chatIa:now')
      ),
    ]);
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
