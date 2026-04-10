import { useState, useEffect, useRef } from 'react';
import { renderMarkdown } from '../lib/markdown.js';

function useDebouncedMarkdown(content, delay) {
  const [rendered, setRendered] = useState(() => renderMarkdown(content));
  const timerRef = useRef(null);

  useEffect(() => {
    if (delay === 0) {
      setRendered(renderMarkdown(content));
      return;
    }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setRendered(renderMarkdown(content)), delay);
    return () => clearTimeout(timerRef.current);
  }, [content, delay]);

  return rendered;
}

function AssistantMessage({ content, streaming }) {
  const ref = useRef(null);
  const rendered = useDebouncedMarkdown(content, streaming ? 50 : 0);

  // Inject copy buttons into code blocks after each render
  useEffect(() => {
    if (!ref.current) return;
    ref.current.querySelectorAll('pre:not([data-has-copy])').forEach(pre => {
      pre.setAttribute('data-has-copy', '1');

      const header = document.createElement('div');
      header.className = 'code-header';

      const langSpan = document.createElement('span');
      langSpan.className = 'code-lang';
      langSpan.textContent = pre.getAttribute('data-lang') || '';

      const btn = document.createElement('button');
      btn.textContent = 'Copy';
      btn.className = 'copy-btn';
      btn.addEventListener('click', () => {
        const code = pre.querySelector('code')?.textContent || '';
        navigator.clipboard.writeText(code).then(() => {
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
        });
      });

      header.appendChild(langSpan);
      header.appendChild(btn);
      pre.insertAdjacentElement('afterbegin', header);
    });
  }, [rendered]);

  return (
    <div className="px-4 py-3 max-w-3xl mx-auto w-full">
      <div
        ref={ref}
        className={`prose text-sm leading-relaxed text-[#ececec] max-w-none${streaming && content ? ' cursor' : ''}`}
        dangerouslySetInnerHTML={{ __html: rendered }}
      />
    </div>
  );
}

export default function MessageBubble({ message }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end px-4 py-2 max-w-3xl mx-auto w-full">
        <div
          className="max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap"
          style={{ backgroundColor: '#2f2f2f' }}
        >
          {message.content}
        </div>
      </div>
    );
  }

  return <AssistantMessage content={message.content} streaming={message.streaming} />;
}
