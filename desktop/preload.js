// Gives the page a small, fixed API to the desktop app: ask Claude Code, stop a request, save a file.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fbDesktop', {
  sample: (id, prompt, model, tier) => ipcRenderer.invoke('fb:sample', { id: String(id), prompt: String(prompt), model: model || null, tier: String(tier || 'default') }),
  abort: id => ipcRenderer.send('fb:abort', String(id)),
  status: () => ipcRenderer.invoke('fb:status'),
  save: (filename, bytes) => ipcRenderer.invoke('fb:save', { filename: String(filename), bytes }),
});
