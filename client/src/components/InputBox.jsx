import { useRef, useEffect } from 'react';

export default function InputBox({ onSend, isStreaming, onStop }) {
  const textareaRef = useRef(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const resize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const submit = () => {
    const value = textareaRef.current?.value.trim();
    if (!value || isStreaming) return;
    textareaRef.current.value = '';
    textareaRef.current.style.height = 'auto';
    onSend(value);
  };

  return (
    <div className="px-4 pb-4 pt-2">
      <div
        className="flex items-end gap-3 rounded-2xl px-4 py-3"
        style={{ backgroundColor: '#2f2f2f', border: '1px solid #3f3f3f' }}
      >
        <textarea
          ref={textareaRef}
          rows={1}
          placeholder="Message MikeGPT..."
          onKeyDown={handleKeyDown}
          onInput={resize}
          className="flex-1 resize-none bg-transparent text-sm text-[#ececec] placeholder-[#6b6b6b] outline-none leading-6"
          style={{ maxHeight: '200px', overflowY: 'auto' }}
        />
        <button
          onClick={isStreaming ? onStop : submit}
          className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-opacity hover:opacity-80"
          style={{ backgroundColor: isStreaming ? '#555' : '#19c37d' }}
          title={isStreaming ? 'Stop generating' : 'Send message (Enter)'}
        >
          {isStreaming ? (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="white">
              <rect x="1" y="1" width="10" height="10" rx="1.5" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 1.5L12.5 7L7 12.5M12.5 7H1.5" stroke="white" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      </div>
      <p className="text-center text-xs text-[#555] mt-2">
        Gemma 4 · Running locally via Ollama
      </p>
    </div>
  );
}
