import { marked } from 'marked';
import hljs from 'highlight.js';
import DOMPurify from 'dompurify';

const renderer = new marked.Renderer();

renderer.code = function (token) {
  // marked v5+ passes a token object; older versions pass (code, lang)
  const code = typeof token === 'object' ? (token.text || '') : String(token);
  const lang = typeof token === 'object' ? (token.lang || '') : (arguments[1] || '');
  const validLang = lang && hljs.getLanguage(lang) ? lang : 'plaintext';
  const highlighted = hljs.highlight(code, { language: validLang }).value;
  return `<pre data-lang="${validLang}"><code class="hljs language-${validLang}">${highlighted}</code></pre>`;
};

marked.use({
  renderer,
  breaks: true,
  gfm: true,
});

export function renderMarkdown(text) {
  if (!text) return '';
  const html = marked.parse(text);
  return DOMPurify.sanitize(html, {
    ADD_TAGS: ['pre', 'code'],
    ADD_ATTR: ['class', 'data-lang'],
  });
}
