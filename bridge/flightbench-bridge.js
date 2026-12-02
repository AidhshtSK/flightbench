#!/usr/bin/env node
// Flight Bench ⇄ Claude Code bridge for the browser version.
// Run:  node bridge/flightbench-bridge.js
// Then open Flight Bench (GitHub Pages or index.html) in the same computer's browser:
// the Assistant panel and the Analysis button answer through your own Claude Code.
//
// It listens only on 127.0.0.1 and only answers pages from the origins below.
// Add more with FLIGHTBENCH_ORIGINS="https://example.com,https://other.org".
'use strict';
const http = require('http');
const core = require('./claude-core');

const PORT = +process.env.FLIGHTBENCH_PORT || 8787;
const ORIGINS = new Set(['https://aidhshtsk.github.io', 'null']
  .concat((process.env.FLIGHTBENCH_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)));
const allowed = o => !o || ORIGINS.has(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
let busy = 0;

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;
  if (!allowed(origin)) { res.writeHead(403); return res.end('origin not allowed'); }
  const cors = {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Private-Network': 'true',
    'Vary': 'Origin',
  };
  const send = (code, obj) => { res.writeHead(code, Object.assign({ 'Content-Type': 'application/json' }, cors)); res.end(JSON.stringify(obj)); };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (req.method === 'GET' && req.url === '/status') {
    return core.version().then(v => send(v ? 200 : 503, { ok: !!v, claude: v, app: 'flightbench-bridge' }));
  }
  if (req.method === 'POST' && req.url === '/sample') {
    if (busy >= 2) return send(429, { error: { code: 'rate_limited', message: 'The bridge is already answering two requests. Try again in a moment.' } });
    let body = '';
    req.on('data', d => { body += d; if (body.length > 4e6) req.destroy(); });
    req.on('end', async () => {
      let q;
      try { q = JSON.parse(body); } catch (e) { return send(400, { error: { code: 'invalid_argument', message: 'Bad request.' } }); }
      if (typeof q.prompt !== 'string' || !q.prompt) return send(400, { error: { code: 'invalid_argument', message: 'Missing prompt.' } });
      const ac = new AbortController();
      res.on('close', () => { if (!res.writableEnded) ac.abort(); });
      busy++;
      try { send(200, await core.run(q.prompt, { model: q.model, tier: q.tier, signal: ac.signal })); }
      catch (e) { if (!res.writableEnded) send(502, { error: e }); }
      finally { busy--; }
    });
    return;
  }
  send(404, { error: { code: 'not_found', message: 'Unknown path.' } });
});

server.listen(PORT, '127.0.0.1', async () => {
  const v = await core.version();
  console.log(`Flight Bench bridge on http://127.0.0.1:${PORT}`);
  console.log(v ? `Using Claude Code ${v}` : 'Claude Code was not found: install it and run "claude" once to sign in, or set FLIGHTBENCH_CLAUDE.');
  console.log('Allowed pages: ' + [...ORIGINS].join(', ') + ', and http://localhost');
  console.log('Leave this window open while you use the assistant. Press Ctrl+C to stop.');
});
