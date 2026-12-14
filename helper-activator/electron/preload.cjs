const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('bmHelper', {
  version: (process.argv.find(a => a.startsWith('--bm-version=')) || '').slice(13),
  platform: (process.argv.find(a => a.startsWith('--bm-platform=')) || '').slice(14),
  scan: type => ipcRenderer.invoke('helper:scan', type),
  activate: host => ipcRenderer.invoke('helper:activate', host),
  pair: (host, pairingHost, code) => ipcRenderer.invoke('helper:pair', host, pairingHost, code),
  progress: callback => { const listener = (_, text) => callback(text); ipcRenderer.on('helper:progress', listener); return () => ipcRenderer.removeListener('helper:progress', listener); },
});
