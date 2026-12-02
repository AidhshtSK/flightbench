// Flight Bench desktop app (Electron). Opens the simulator in its own window and connects the
// assistant to the user's own Claude Code CLI on this computer (see ../bridge/claude-core.js).
'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const fs = require('fs');
const path = require('path');
const core = require('./claude-core');

const jobs = new Map();
let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 960, minHeight: 600,
    backgroundColor: '#141414', title: 'Flight Bench', autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  // links open in the normal browser, never inside the app
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
}

ipcMain.handle('fb:sample', async (e, { id, prompt, model, tier }) => {
  const ac = new AbortController();
  jobs.set(id, ac);
  try { return await core.run(String(prompt || ''), { model: model || undefined, tier, signal: ac.signal }); }
  catch (err) { return { error: err }; }
  finally { jobs.delete(id); }
});
ipcMain.on('fb:abort', (e, id) => { const j = jobs.get(id); if (j) j.abort(); });
ipcMain.handle('fb:status', () => core.version());
ipcMain.handle('fb:save', async (e, { filename, bytes }) => {
  const r = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender), { defaultPath: path.join(app.getPath('documents'), path.basename(String(filename || 'flight-bench.txt'))) });
  if (r.canceled || !r.filePath) return { canceled: true };
  fs.writeFileSync(r.filePath, Buffer.from(bytes));
  return { ok: true, path: r.filePath };
});

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => { Menu.setApplicationMenu(null); createWindow(); });
  app.on('window-all-closed', () => app.quit());
}
