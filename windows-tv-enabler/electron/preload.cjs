const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('bmTv', {
  version: (process.argv.find(a => a.startsWith('--bm-version=')) || '').slice(13),
  login: pin => ipcRenderer.invoke('bm:login', pin),
  setToken: token => ipcRenderer.invoke('bm:set-token', token),
  refresh: (address, token) => ipcRenderer.invoke('bm:refresh', address, token),
  scan: type => ipcRenderer.invoke('bm:scan', type === 'android' || type === 'all' ? type : 'amazon'),
  showCode: (address, code) => ipcRenderer.invoke('bm:show-code', address, code),
  linkReport: (code, checks, device, address) => ipcRenderer.invoke('bm:link-report', code, checks, device, address),
  pair: (ip, pairPort, code) => ipcRenderer.invoke('bm:pair', ip, pairPort, code),
  check: address => ipcRenderer.invoke('bm:check', address),
  installHelper: address => ipcRenderer.invoke('bm:install-helper', address),
  installControl: address => ipcRenderer.invoke('bm:install-control', address),
  listApps: address => ipcRenderer.invoke('bm:list-apps', address),
  sendInstaller: address => ipcRenderer.invoke('bm:send-installer', address),
  installApps: (address, only) => ipcRenderer.invoke('bm:install-apps', address, only),
  activate: address => ipcRenderer.invoke('bm:activate', address),
  openCodeApp: address => ipcRenderer.invoke('bm:open-code-app', address),
  officeOpen: () => ipcRenderer.invoke('bm:office-open'),
  staffTicket: (shareToken, device, apps, ticketId) => ipcRenderer.invoke('bm:staff-ticket', shareToken, device, apps, ticketId),
  handoff: (code) => ipcRenderer.invoke('bm:handoff', code),
  ticketSupport: (ticketId, token) => ipcRenderer.invoke('bm:ticket-support', ticketId, token),
  keepAwake: on => ipcRenderer.invoke('bm:keep-awake', !!on),
  selfInstall: (token, apps, tvAddress) => ipcRenderer.invoke('bm:self-install', token, apps, tvAddress),
  confirmCode: (checks, device, address, kind) => ipcRenderer.invoke('bm:confirm-code', checks, device, address, kind),
  progress: callback => {
    const listener = (_, text) => callback(text);
    ipcRenderer.on('bm:progress', listener);
    return () => ipcRenderer.removeListener('bm:progress', listener);
  },
});
