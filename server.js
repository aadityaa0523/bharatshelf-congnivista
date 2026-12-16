// BharatShelf local server: serves the prototype and gives it live AI (Gemini),
// Hindi dictation, Hindi text-to-speech and downloads through a small browser shim.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

try { process.loadEnvFile(); } catch { /* no .env file: use the shell environment */ }

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const PORT = Number(process.env.PORT) || 5173;
const HOST = process.env.HOST || '127.0.0.1'; // 0.0.0.0 exposes the AI proxy to your network
const MAX_BODY = 100_000;

// The page asks for capabilities through window.claude.use(name), as it does on claude.ai.
// This shim answers locally. Without an API key the AI calls fail and the page uses its cached demo answers.
export const SHIM = `<script>
{
  const call = async (prompt, json) => {
    const text = typeof prompt === 'string' ? prompt : prompt.map(m => m.content).join('\\n');
    const r = await fetch('/api/llm', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({prompt: text, json})});
    if (!r.ok) throw {code: r.status === 503 ? 'unavailable' : 'error', message: await r.text()};
    return r.json();
  };
  const sample = async p => ({text: (await call(p, false)).text, truncated: false});
  sample.json = async p => (await call(p, true)).value;

  const tts = 'speechSynthesis' in window ? {
    speak: (t, o = {}) => new Promise((res, rej) => {
      const u = new SpeechSynthesisUtterance(t);
      u.lang = o.language === 'hi' ? 'hi-IN' : (o.language || 'en-IN');
      u.onend = res; u.onerror = () => rej({code: 'error'});
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    }),
    stop: () => speechSynthesis.cancel(), onState() {}
  } : null;

  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const dictation = Rec ? (() => {
    let r, cb = {};
    return {
      onPartial: f => { cb.p = f; }, onFinal: f => { cb.f = f; }, onState: f => { cb.s = f; },
      start() {
        r = new Rec(); r.lang = 'hi-IN'; r.interimResults = true; r.continuous = true;
        r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; (e.results[i].isFinal ? cb.f : cb.p)?.({text: t}); } };
        r.onend = () => cb.s?.({state: 'idle', reason: 'stopped'});
        r.start(); cb.s?.({state: 'listening'});
        return Promise.resolve();
      },
      stop() { r?.stop(); return Promise.resolve(); }
    };
  })() : null;

  const downloads = {save: ({filename, data}) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return Promise.resolve();
  }};

  const caps = {sample, tts, dictation, downloads};
  window.claude = {use: name => Promise.resolve(caps[name] ?? null)};
}
</script>`;

export const inject = html => html.replace('</head>', SHIM + '</head>');

// Gemini sometimes wraps JSON in a code fence even when asked for JSON.
export const parseJson = t => JSON.parse(t.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''));

async function llm(prompt, json) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: {'content-type': 'application/json', 'x-goog-api-key': KEY},
    body: JSON.stringify({
      contents: [{role: 'user', parts: [{text: prompt}]}],
      generationConfig: json ? {responseMimeType: 'application/json'} : {}
    })
  });
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const d = await r.json();
  const text = d.candidates?.[0]?.content?.parts?.map(p => p.text).join('') ?? '';
  return json ? {value: parseJson(text)} : {text};
}

async function readBody(req) {
  let body = '';
  for await (const c of req) {
    body += c;
    if (body.length > MAX_BODY) throw Object.assign(new Error('body too large'), {status: 413});
  }
  return body;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'POST' && req.url === '/api/llm') {
      if (!KEY) { res.writeHead(503).end('GEMINI_API_KEY not set: preset orders use cached answers'); return; }
      let input;
      try { input = JSON.parse(await readBody(req)); } catch (e) { res.writeHead(e.status || 400).end(e.message); return; }
      if (typeof input.prompt !== 'string' || !input.prompt) { res.writeHead(400).end('prompt required'); return; }
      const out = await llm(input.prompt, !!input.json);
      res.writeHead(200, {'content-type': 'application/json'}).end(JSON.stringify(out));
      return;
    }
    if (req.method === 'GET' && (req.url === '/' || req.url.startsWith('/?'))) {
      const html = await readFile(new URL('./public/index.html', import.meta.url), 'utf8');
      res.writeHead(200, {'content-type': 'text/html; charset=utf-8'}).end(inject(html));
      return;
    }
    res.writeHead(404).end('not found');
  } catch (e) {
    console.error(e.message);
    if (!res.headersSent) res.writeHead(502).end(String(e.message));
  }
});

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  server.listen(PORT, HOST, () => console.log(
    `BharatShelf on http://localhost:${PORT} | AI: ${KEY ? `live (${MODEL})` : 'off, preset orders use cached answers'}`
  ));
}
