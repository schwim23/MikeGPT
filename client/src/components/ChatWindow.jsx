import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';
import TypingIndicator from './TypingIndicator.jsx';
import InputBox from './InputBox.jsx';

const SUGGESTED_PROMPTS = [
  'Explain a concept simply',
  'Write a Python function',
  'Debug my code',
  'Compare two approaches',
];

function EmptyState({ onPrompt }) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3 text-[#9a9a9a] px-4">
      <div className="text-3xl font-semibold text-[#ececec] tracking-tight">MikeGPT</div>
      <div className="text-sm">Powered by Gemma 4 · Fully local</div>
      <div className="grid grid-cols-2 gap-2 mt-4 w-full max-w-sm">
        {SUGGESTED_PROMPTS.map(p => (
          <button
            key={p}
            onClick={() => onPrompt(p)}
            className="text-left text-sm px-3 py-2.5 rounded-xl text-[#9a9a9a] hover:text-[#ececec] transition-colors"
            style={{ border: '1px solid #3f3f3f', backgroundColor: 'transparent' }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#2f2f2f')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

function SearchingIndicator({ query }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2 text-sm text-[#9a9a9a]">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#19c37d" strokeWidth="1.5" strokeLinecap="round" className="animate-spin" style={{ animationDuration: '1s' }}>
        <circle cx="7" cy="7" r="5" strokeDasharray="20" strokeDashoffset="10" />
      </svg>
      <span>Searching: <em className="text-[#ececec]">{query}</em></span>
    </div>
  );
}

export default function ChatWindow({ conversation, onSend, isStreaming, searchQuery, onStop }) {
  const bottomRef = useRef(null);
  const messages = conversation?.messages ?? [];
  const lastMsg = messages[messages.length - 1];
  const showTyping = isStreaming && lastMsg?.role === 'user' && !searchQuery;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, lastMsg?.content]);

  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: '#212121' }}>
      <div className="flex-1 overflow-y-auto py-6">
        {messages.length === 0 ? (
          <EmptyState onPrompt={onSend} />
        ) : (
          <>
            {messages.map((msg, i) => (
              <MessageBubble key={i} message={msg} />
            ))}
            {searchQuery && <SearchingIndicator query={searchQuery} />}
            {showTyping && <TypingIndicator />}
            <div ref={bottomRef} />
          </>
        )}
      </div>
      <InputBox onSend={onSend} isStreaming={isStreaming} onStop={onStop} />
    </div>
  );
}
