// Captures README screenshots and demo clips of Flight Bench in headless Chromium.
// Usage: node tools/capture.js <outdir>   (serves index.html from the repo root)
'use strict';
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const root = path.join(__dirname, '..');
const out = path.resolve(process.argv[2] || 'media');
fs.mkdirSync(out, { recursive: true });
const W = 1280, H = 800;

const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'application/javascript' });
  fs.createReadStream(f).pipe(r);
});

const wait = ms => new Promise(r => setTimeout(r, ms));
const ev = (p, js) => p.evaluate(js).catch(e => console.warn('step failed:', String(e).slice(0, 160)));

async function open(browser, video) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: video ? 1 : 2,
    colorScheme: 'dark', ...(video ? { recordVideo: { dir: path.join(out, 'raw'), size: { width: W, height: H } } } : {}) });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.warn('page error:', e.message));
  await p.goto('http://127.0.0.1:8099/index.html');
  await p.waitForFunction(() => window.THREE && typeof loadExample === 'function', null, { timeout: 60000 });
  await wait(1500);
  return { ctx, p };
}
const shot = (p, name) => p.screenshot({ path: path.join(out, name + '.png') }).then(() => console.log('saved', name));
const closeHome = p => ev(p, () => { const x = document.querySelector('.home .hx'); if (x) x.click(); });

(async () => {
  await new Promise(r => server.listen(8099, '127.0.0.1', r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

  // Stills
  { const { ctx, p } = await open(browser, false);
    await shot(p, 'home');
    await closeHome(p);
    await ev(p, () => loadExample('pi')); await wait(800);
    await ev(p, () => setView('iso')); await wait(1800);
    await shot(p, 'bench-3d');
    await ev(p, () => runSim()); await wait(2000);
    await shot(p, 'running');
    await ev(p, () => runSim()); await wait(500);
    await ev(p, () => loadExample('quad')); await wait(800);
    await ev(p, () => setView('iso')); await wait(1800);
    await shot(p, 'quad-3d');
    await ev(p, () => { prefs.schStyle = 'simple'; setView('top'); }); await wait(2000);
    await shot(p, 'schematic-2d');
    await ev(p, () => { prefs.schStyle = 'detail'; }); await wait(2500);
    await shot(p, 'detailed-2d');
    await ctx.close(); }

  // Clip 1: building around the bench (orbiting views of a wired project, then running it)
  { const { ctx, p } = await open(browser, true);
    await closeHome(p);
    await ev(p, () => loadExample('esc')); await wait(1200);
    for (const v of ['iso', 'front', 'right', 'iso']) { await p.evaluate(v2 => setView(v2), v).catch(() => {}); await wait(1600); }
    await ev(p, () => runSim()); await wait(4000);
    await p.evaluate(() => { prefs.schStyle = 'detail'; setView('top'); }).catch(() => {}); await wait(3500);
    await p.evaluate(() => setView('iso')).catch(() => {}); await wait(2000);
    const v = p.video(); await ctx.close(); fs.renameSync(await v.path(), path.join(out, 'demo-bench.webm')); console.log('saved demo-bench.webm'); }

  // Clip 2: the quad motor test running
  { const { ctx, p } = await open(browser, true);
    await closeHome(p);
    await ev(p, () => loadExample('quad')); await wait(1000);
    await ev(p, () => setView('iso')); await wait(1500);
    await ev(p, () => runSim()); await wait(6000);
    const v = p.video(); await ctx.close(); fs.renameSync(await v.path(), path.join(out, 'demo-quad.webm')); console.log('saved demo-quad.webm'); }

  await browser.close(); server.close();
  fs.rmSync(path.join(out, 'raw'), { recursive: true, force: true });
})().catch(e => { console.error(e); process.exit(1); });
