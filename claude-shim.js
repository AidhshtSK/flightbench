// Lets Flight Bench use the person's own Claude Code for the assistant when the page is not running on claude.ai:
//  - in the Windows desktop app, through the app itself (window.fbDesktop, from desktop/preload.js);
//  - in a browser, through the local bridge (node bridge/flightbench-bridge.js) on http://127.0.0.1:8787.
// It provides the small part of claude.ai's window.claude API that Flight Bench uses ('sample' and 'downloads').
(function () {
  if (window.claude && window.claude.use) return; // on claude.ai: use the real runtime
  var D = window.fbDesktop || null, base = null, mode = null, probing = null;

  function probe() {
    if (D) return Promise.resolve('desktop');
    if (probing) return probing;
    probing = new Promise(function (resolve) {
      var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 1500);
      fetch('http://127.0.0.1:8787/status', { signal: ac.signal })
        .then(function (r) { return r.json().then(function (j) { clearTimeout(t); if (j && j.app === 'flightbench-bridge') { base = 'http://127.0.0.1:8787'; resolve('http'); } else resolve(null); }); })
        .catch(function () { clearTimeout(t); resolve(null); });
    });
    return probing;
  }

  function toPrompt(input, json) {
    var msgs = typeof input === 'string' ? [{ role: 'user', content: input }] : input;
    var p = msgs.length === 1 ? String(msgs[0].content) : msgs.map(function (m) { return (m.role === 'assistant' ? 'ASSISTANT: ' : 'USER: ') + m.content; }).join('\n\n');
    if (json) p += '\n\nReply with ONLY one JSON object: no prose before or after it and no code fences.';
    return p;
  }

  function parseJSON(t) {
    var s = String(t || '').trim(), m = s.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (m) s = m[1].trim();
    try { return JSON.parse(s); } catch (e) {}
    var a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)); } catch (e) {} }
    return undefined;
  }

  function ask(prompt, opts) {
    opts = opts || {};
    var sig = opts.signal;
    if (sig && sig.aborted) return Promise.reject({ code: 'aborted', message: 'Stopped.' });
    if (mode === 'desktop') {
      var id = Math.random().toString(36).slice(2);
      if (sig) sig.addEventListener('abort', function () { D.abort(id); });
      return D.sample(id, prompt, opts.model || null, opts.modelTier || 'default').then(function (r) { if (r && r.error) throw r.error; return r.text; });
    }
    return fetch(base + '/sample', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: prompt, model: opts.model, tier: opts.modelTier }), signal: sig })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) throw (j.error || { code: 'failed', message: 'The bridge returned an error.' }); return j.text; }); },
            function (e) { throw (e && e.name === 'AbortError') ? { code: 'aborted', message: 'Stopped.' } : { code: 'unavailable', message: 'The Claude Code bridge stopped answering. Is it still running?' }; });
  }

  function makeSample() {
    var f = function (input, opts) {
      return ask(toPrompt(input, false), opts).then(function (text) {
        if (opts && opts.onText) { try { opts.onText({ text: text, delta: text }); } catch (e) {} }
        return { text: text, truncated: false };
      });
    };
    f.json = function (input, opts) {
      return ask(toPrompt(input, true), opts).then(function (t) {
        var v = parseJSON(t);
        if (v === undefined) throw { code: 'invalid_output', message: 'The reply was not valid JSON. Try again.' };
        return v;
      });
    };
    f.limits = function () { return Promise.resolve({ tools: false, images: false }); };
    return f;
  }

  function makeDownloads() {
    if (!D) return null; // in a browser, Flight Bench falls back to a normal download
    return { save: function (o) {
      return o.data.arrayBuffer().then(function (buf) { return D.save(o.filename, new Uint8Array(buf)); })
        .then(function (r) { if (r && r.canceled) throw { code: 'dismissed', message: 'Not saved.' }; });
    } };
  }

  window.claude = { use: function (name) {
    if (name === 'sample') return probe().then(function (m) { mode = m; return m ? makeSample() : null; });
    if (name === 'downloads') return Promise.resolve(makeDownloads());
    return Promise.resolve(null);
  } };
})();
