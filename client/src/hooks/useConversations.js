import { useState, useEffect, useCallback } from 'react';
import { loadConversations, saveConversations } from '../lib/storage.js';

export function useConversations() {
  const [conversations, setConversations] = useState(() => loadConversations());
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  const createConversation = useCallback(() => {
    const id = crypto.randomUUID();
    setConversations(prev => [
      { id, title: 'New Chat', messages: [], createdAt: Date.now() },
      ...prev,
    ]);
    setActiveId(id);
    return id;
  }, []);

  const deleteConversation = useCallback((id) => {
    setConversations(prev => prev.filter(c => c.id !== id));
    setActiveId(prev => (prev === id ? null : prev));
  }, []);

  const addUserMessage = useCallback((convId, content) => {
    setConversations(prev =>
      prev.map(c =>
        c.id !== convId
          ? c
          : { ...c, messages: [...c.messages, { role: 'user', content }] }
      )
    );
  }, []);

  const addAssistantPlaceholder = useCallback((convId) => {
    setConversations(prev =>
      prev.map(c =>
        c.id !== convId
          ? c
          : {
              ...c,
              messages: [...c.messages, { role: 'assistant', content: '', streaming: true }],
            }
      )
    );
  }, []);

  const appendChunk = useCallback((convId, chunk) => {
    setConversations(prev =>
      prev.map(c => {
        if (c.id !== convId) return c;
        const msgs = [...c.messages];
        const last = msgs[msgs.length - 1];
        if (last?.role === 'assistant' && last.streaming) {
          msgs[msgs.length - 1] = { ...last, content: last.content + chunk };
        }
        return { ...c, messages: msgs };
      })
    );
  }, []);

  const finalizeStream = useCallback((convId) => {
    setConversations(prev =>
      prev.map(c => {
        if (c.id !== convId) return c;
        const messages = c.messages.map(m =>
          m.streaming ? { ...m, streaming: false } : m
        );
        const title =
          c.title === 'New Chat'
            ? (messages.find(m => m.role === 'user')?.content || 'New Chat').slice(0, 40)
            : c.title;
        return { ...c, messages, title };
      })
    );
  }, []);

  const activeConversation = conversations.find(c => c.id === activeId) ?? null;

  return {
    conversations,
    activeId,
    activeConversation,
    setActiveId,
    createConversation,
    deleteConversation,
    addUserMessage,
    addAssistantPlaceholder,
    appendChunk,
    finalizeStream,
  };
}
