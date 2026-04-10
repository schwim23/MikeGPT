import { useState, useCallback, useRef } from 'react';

export function useStreamingChat() {
  const [isStreaming, setIsStreaming] = useState(false);
  const [searchQuery, setSearchQuery] = useState(null);
  const readerRef = useRef(null);

  const sendMessage = useCallback(async (messages, { onChunk, onDone, onError }) => {
    setIsStreaming(true);
    setSearchQuery(null);
    const decoder = new TextDecoder();
    let buffer = '';
    let currentEvent = 'message';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3 * 60 * 1000);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Request failed' }));
        onError(err.error || 'Request failed');
        return;
      }

      if (!res.body) {
        onError('Streaming not supported on this browser');
        return;
      }

      const reader = res.body.getReader();
      readerRef.current = reader;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          // Blank line = end of SSE event block, reset event name
          if (line === '') {
            currentEvent = 'message';
            continue;
          }
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7).trim();
            continue;
          }
          if (!line.startsWith('data: ')) continue;

          const data = line.slice(6).trim();

          if (currentEvent === 'searching') {
            try {
              const { query } = JSON.parse(data);
              setSearchQuery(query);
            } catch {}
            continue;
          }

          if (data === '[DONE]') {
            setSearchQuery(null);
            onDone();
            return; // only valid exit — stream completed normally
          }

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              setSearchQuery(null); // clear indicator once content starts
              onChunk(delta);
            }
          } catch {
            // malformed chunk, skip
          }
        }
      }
      // Reached here only if reader hit done:true without [DONE] — connection dropped
      onError('Connection closed before response completed — try again');
    } catch (err) {
      if (err.name === 'AbortError') {
        onDone(); // user cancelled via stop button
      } else {
        onError(err.message || 'Stream failed');
      }
    } finally {
      clearTimeout(timeout);
      setIsStreaming(false);
      setSearchQuery(null);
      readerRef.current = null;
    }
  }, []);

  const stopStreaming = useCallback(() => {
    readerRef.current?.cancel().catch(() => {});
  }, []);

  return { sendMessage, isStreaming, searchQuery, stopStreaming };
}
