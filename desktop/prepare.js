// Copies the web app into desktop/app for packaging: index.html, the Claude Code shim, the shared bridge
// code, and a local copy of three.js so the desktop app also starts without an internet connection.
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const root = path.join(__dirname, '..');
const out = path.join(__dirname, 'app');
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) return resolve(get(res.headers.location));
      if (res.statusCode !== 200) return reject(new Error('HTTP ' + res.statusCode));
      const chunks = []; res.on('data', c => chunks.push(c)); res.on('end', () => resolve(Buffer.concat(chunks)));
    }).on('error', reject);
  });
}

(async () => {
  fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const local = path.join(out, 'vendor', 'three.min.js');
  try {
    if (!fs.existsSync(local)) fs.writeFileSync(local, await get(THREE));
    html = html.split(`src="${THREE}"`).join('src="vendor/three.min.js"');
    console.log('three.js bundled for offline use');
  } catch (e) {
    console.warn('Could not download three.js (' + e.message + '); the app will load it from the CDN.');
  }
  fs.writeFileSync(path.join(out, 'index.html'), html);
  fs.copyFileSync(path.join(root, 'claude-shim.js'), path.join(out, 'claude-shim.js'));
  fs.copyFileSync(path.join(root, 'bridge', 'claude-core.js'), path.join(__dirname, 'claude-core.js'));
  console.log('desktop/app is ready');
})();
