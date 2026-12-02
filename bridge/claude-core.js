// Runs one assistant request through the user's own Claude Code CLI (`claude -p`).
// Shared by the desktop app (desktop/main.js) and the browser bridge (bridge/flightbench-bridge.js).
// Claude Code runs in an empty temporary folder with its file, shell and web tools turned off,
// so it can only answer with text: Flight Bench applies the reply itself.
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const NO_TOOLS = 'Bash,Read,Edit,MultiEdit,Write,Glob,Grep,LS,WebFetch,WebSearch,NotebookEdit,NotebookRead,Task,TodoWrite';
const MODELS = { quick: 'haiku', default: undefined, complex: 'opus' };

function claudeCommand() {
  const c = process.env.FLIGHTBENCH_CLAUDE || 'claude';
  // with shell:true on Windows a path containing spaces must be quoted
  return process.platform === 'win32' && /\s/.test(c) && !/^".*"$/.test(c) ? `"${c}"` : c;
}

function spawnClaude(args, cwd) {
  return spawn(claudeCommand(), args, {
    cwd,
    shell: process.platform === 'win32', // finds claude.cmd / claude.exe on PATH
    windowsHide: true,
    env: process.env,
  });
}

/** Ask Claude Code. Resolves { text } or rejects { code, message }. */
function run(prompt, { model, tier, signal } = {}) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) return reject({ code: 'aborted', message: 'Stopped.' });
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flightbench-'));
    const args = ['-p', '--output-format', 'json', '--disallowedTools', NO_TOOLS];
    const m = model || MODELS[tier];
    if (m) args.push('--model', m);
    let child;
    try { child = spawnClaude(args, dir); } catch (e) { return reject(notFound()); }
    let out = '', err = '', settled = false;
    const done = (fn, v) => { if (settled) return; settled = true; try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} fn(v); };
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    child.on('error', () => done(reject, notFound()));
    child.on('close', code => {
      if (signal && signal.aborted) return done(reject, { code: 'aborted', message: 'Stopped.' });
      let j = null;
      try { j = JSON.parse(out); } catch (e) {}
      if (j && typeof j.result === 'string' && !j.is_error) return done(resolve, { text: j.result });
      const msg = (j && j.result) || err.trim().split('\n').slice(-3).join(' ').slice(0, 400);
      if (code !== 0 && /not recognized|not found|ENOENT/i.test(err)) return done(reject, notFound());
      if (/log ?in|authenticat|api key/i.test(msg)) return done(reject, { code: 'not_signed_in', message: 'Claude Code is not signed in. Open a terminal, run "claude" once and sign in, then try again.' });
      done(reject, { code: 'failed', message: msg || `Claude Code stopped with exit code ${code}.` });
    });
    if (signal) signal.addEventListener('abort', () => { try { child.kill(); } catch (e) {} });
    child.stdin.on('error', () => {});
    child.stdin.end(prompt);
  });
}

function notFound() {
  return { code: 'not_found', message: 'Claude Code was not found. Install it (https://claude.com/claude-code), run "claude" once in a terminal to sign in, or set FLIGHTBENCH_CLAUDE to the full path of claude.' };
}

/** The installed Claude Code version, or null when it cannot be run. */
function version() {
  return new Promise(resolve => {
    let child, out = '';
    try { child = spawnClaude(['--version'], os.tmpdir()); } catch (e) { return resolve(null); }
    const t = setTimeout(() => { try { child.kill(); } catch (e) {} resolve(null); }, 15000);
    child.stdout.on('data', d => { out += d; });
    child.on('error', () => { clearTimeout(t); resolve(null); });
    child.on('close', code => { clearTimeout(t); resolve(code === 0 ? out.trim() : null); });
  });
}

module.exports = { run, version };
