const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3001;
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const SEARXNG_URL = process.env.SEARXNG_URL || 'http://searxng:8080';
const MODEL = process.env.MODEL || 'gemma4:e4b';

app.use(cors());
app.use(express.json());
app.use((req, _res, next) => { console.log(`[${req.method}] ${req.path} from ${req.ip}`); next(); });

const WEB_SEARCH_TOOL = {
  type: 'function',
  function: {
    name: 'web_search',
    description:
      'Search the web for current information, recent news, facts, or anything requiring up-to-date knowledge beyond your training data.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The search query' },
      },
      required: ['query'],
    },
  },
};

async function performSearch(query) {
  const url = `${SEARXNG_URL}/search?q=${encodeURIComponent(query)}&format=json&language=en-US`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`SearXNG returned ${res.status}`);
  const data = await res.json();
  const results = (data.results || []).slice(0, 5);
  if (results.length === 0) return 'No results found for that query.';
  return results
    .map((r, i) => `[${i + 1}] ${r.title}\nURL: ${r.url}\n${r.content || r.snippet || ''}`)
    .join('\n\n');
}

function sseChunk(content) {
  return `data: ${JSON.stringify({ choices: [{ delta: { content }, finish_reason: null }] })}\n\n`;
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;
  console.log(`[chat] request from ${req.ip} | ${messages?.length} messages | last: "${String(messages?.at(-1)?.content ?? '').slice(0, 80)}"`);
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages array required' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  let currentMessages = messages;
  let clientGone = false;

  // Heartbeat: keeps the connection alive through Tailscale/mobile proxies
  // while the model is "thinking" before the first token arrives
  const heartbeat = setInterval(() => {
    if (!clientGone) res.write(': ping\n\n');
  }, 15000);

  // Use res.on('close') not req.on('close') — req fires when the POST body
  // is fully consumed (immediately), not when the client disconnects
  res.on('close', () => {
    clientGone = true;
    clearInterval(heartbeat);
    console.log(`[chat] client disconnected from ${req.ip}`);
  });

  try {
    // Agentic loop: max 3 turns to prevent runaway tool use
    for (let turn = 0; turn < 3; turn++) {
      if (clientGone) break;

      let ollamaRes;
      try {
        ollamaRes = await fetch(`${OLLAMA_URL}/v1/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: MODEL,
            messages: currentMessages,
            tools: [WEB_SEARCH_TOOL],
            stream: true,
          }),
        });
      } catch (err) {
        if (!clientGone) res.write(sseChunk(`\n\n*Error: Cannot reach Ollama — ${err.message}*`));
        break;
      }

      if (!ollamaRes.ok) {
        const text = await ollamaRes.text().catch(() => '');
        if (!clientGone) res.write(sseChunk(`\n\n*Ollama error ${ollamaRes.status}: ${text.slice(0, 200)}*`));
        break;
      }

      let buffer = '';
      const toolCalls = {};
      let isToolUse = false;
      let assistantContent = '';

      for await (const rawChunk of ollamaRes.body) {
        if (clientGone) { try { ollamaRes.body.destroy(); } catch {} break; }
        buffer += rawChunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (payload === '[DONE]') break;

          let parsed;
          try { parsed = JSON.parse(payload); } catch { continue; }

          const delta = parsed.choices?.[0]?.delta;
          if (!delta) continue;

          if (delta.tool_calls) {
            isToolUse = true;
            for (const tc of delta.tool_calls) {
              const idx = tc.index ?? 0;
              if (!toolCalls[idx]) {
                toolCalls[idx] = { id: '', type: 'function', function: { name: '', arguments: '' } };
              }
              if (tc.id) toolCalls[idx].id = tc.id;
              if (tc.function?.name) toolCalls[idx].function.name += tc.function.name;
              if (tc.function?.arguments) toolCalls[idx].function.arguments += tc.function.arguments;
            }
          } else if (delta.content && !isToolUse) {
            assistantContent += delta.content;
            if (!clientGone) res.write(`data: ${payload}\n\n`);
          }
        }
      }

      if (!isToolUse) break; // Normal response — done

      // --- Execute tool calls ---
      const toolCallsArr = Object.values(toolCalls);
      const toolResultMessages = [];

      for (const tc of toolCallsArr) {
        if (tc.function.name !== 'web_search') continue;

        let query;
        try { query = JSON.parse(tc.function.arguments).query; }
        catch { query = tc.function.arguments; }

        if (!clientGone) {
          res.write(`event: searching\ndata: ${JSON.stringify({ query })}\n\n`);
        }

        let results;
        try {
          results = await performSearch(query);
        } catch (err) {
          results = `Search failed: ${err.message}. Please answer from your training data.`;
        }

        toolResultMessages.push({ role: 'tool', tool_call_id: tc.id, content: results });
      }

      currentMessages = [
        ...currentMessages,
        { role: 'assistant', content: assistantContent, tool_calls: toolCallsArr },
        ...toolResultMessages,
      ];
    }
  } catch (err) {
    if (!clientGone) res.write(sseChunk(`\n\n*Unexpected error: ${err.message}*`));
  }

  clearInterval(heartbeat);
  if (!clientGone) {
    res.write('data: [DONE]\n\n');
    res.end();
  }
});

app.listen(PORT, () => {
  console.log(`MikeGPT server on :${PORT} | Ollama: ${OLLAMA_URL} | SearXNG: ${SEARXNG_URL}`);
});
