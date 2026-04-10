import { useCallback } from 'react';
import { useConversations } from './hooks/useConversations.js';
import { useStreamingChat } from './hooks/useStreamingChat.js';
import Sidebar from './components/Sidebar.jsx';
import ChatWindow from './components/ChatWindow.jsx';

export default function App() {
  const {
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
  } = useConversations();

  const { sendMessage, isStreaming, searchQuery, stopStreaming } = useStreamingChat();

  const handleSend = useCallback(async (content) => {
    // Build message history BEFORE state updates (state updates are async)
    let convId = activeId;
    const existingConv = conversations.find(c => c.id === convId);
    const history = existingConv
      ? existingConv.messages
          .filter(m => !m.streaming)
          .map(({ role, content }) => ({ role, content }))
      : [];

    // Create conversation if none is active
    if (!convId) {
      convId = createConversation();
    }

    // Update UI state
    addUserMessage(convId, content);
    addAssistantPlaceholder(convId);

    // Send to API
    await sendMessage([...history, { role: 'user', content }], {
      onChunk: chunk => appendChunk(convId, chunk),
      onDone: () => finalizeStream(convId),
      onError: err => {
        appendChunk(convId, `\n\n*Error: ${err}*`);
        finalizeStream(convId);
      },
    });
  }, [
    activeId,
    conversations,
    createConversation,
    addUserMessage,
    addAssistantPlaceholder,
    appendChunk,
    finalizeStream,
    sendMessage,
  ]);

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={setActiveId}
        onNew={createConversation}
        onDelete={deleteConversation}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <ChatWindow
          conversation={activeConversation}
          onSend={handleSend}
          isStreaming={isStreaming}
          searchQuery={searchQuery}
          onStop={stopStreaming}
        />
      </div>
    </div>
  );
}
