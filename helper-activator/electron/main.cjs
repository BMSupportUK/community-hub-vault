const { app, BrowserWindow, ipcMain, powerSaveBlocker, dialog } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFile } = require('node:child_process');
const core = require('../windows-tv-enabler/core.cjs');
const { scan } = require('../windows-tv-enabler/discovery.cjs');
const { activateHelper, validHost, adbOutcome, deviceWording } = require('../workflow.cjs');
const page = path.join(__dirname, '..', 'renderer', 'index.html');
const adbPath = path.join(__dirname, '..', 'tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let win, busy = false, awake;
function adb(args) {
  const keys = path.join(app.getPath('userData'), 'adb');
  fs.mkdirSync(keys, { recursive: true });
  return new Promise((resolve, reject) => execFile(adbPath, ['-P', '5039', ...args], {
    windowsHide: true, timeout: core.adbTimeout(args), maxBuffer: 1024 * 1024,
    env: { ...process.env, ANDROID_USER_HOME: keys, ADB_VENDOR_KEYS: path.join(keys, 'adbkey') },
  }, (error, stdout, stderr) => {
    const result = adbOutcome(args, error, stdout, stderr);
    if (result.ok) resolve(result.output); else reject(new Error(result.message));
  }));
}
const progress = text => { if (win && !win.isDestroyed()) win.webContents.send('helper:progress', deviceWording(text)); };
const temp = () => path.join(app.getPath('temp'), 'bm-helper-activator');
function guarded(handler) {
  return async (event, ...args) => {
    if (event.sender !== win?.webContents || event.senderFrame?.url !== pathToFileURL(page).href) throw new Error('Untrusted window.');
    if (busy) throw new Error('Another task is already running.');
    busy = true; awake = powerSaveBlocker.start('prevent-app-suspension');
    try { return await handler(...args); }
    catch (error) { throw new Error(deviceWording(error?.message || 'Something went wrong. Please try again.')); }
    finally { powerSaveBlocker.stop(awake); awake = undefined; busy = false; }
  };
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    win = new BrowserWindow({ width: 900, height: 880, minWidth: 620, minHeight: 650, title: 'BM Helper Activator', backgroundColor: '#121416', autoHideMenuBar: true,
      webPreferences: { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, additionalArguments: [`--bm-version=${app.getVersion()}`, `--bm-platform=${process.platform}`] } });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', event => event.preventDefault());
    win.on('close', event => { if (busy && dialog.showMessageBoxSync(win, { type: 'warning', message: 'Device setup is still running. Close anyway?', buttons: ['Keep working', 'Close'], defaultId: 0, cancelId: 0 }) === 0) event.preventDefault(); });
    ipcMain.handle('helper:scan', guarded(type => scan(type === 'android' ? 'android' : 'amazon')));
    ipcMain.handle('helper:activate', guarded(host => activateHelper(host, progress, {
      check: h => core.checkExisting(h, adb, progress, delay),
      installHelper: h => core.installHelper(h, adb, progress, delay, globalThis.fetch, temp(), { open: false }),
      installControl: h => core.installControl(h, adb, progress, delay, globalThis.fetch, temp()),
      activate: h => core.activate(h, adb, progress, delay, { open: false }),
      open: h => core.openCodeApp(h, adb, progress, delay),
      readCode: h => core.readHelperCode(h, adb, progress, delay, { open: false }),
    })));
    ipcMain.handle('helper:pair', guarded(async (host, pairingHost, code) => {
      if (!validHost(host) || !validHost(pairingHost) || !/^\d{6}$/.test(String(code))) throw new Error('Enter the Device’s two debugging addresses and six-digit Wi-Fi pairing code.');
      const target = core.splitAddress(host), pairing = core.splitAddress(pairingHost);
      if (target.ip !== pairing.ip || !String(pairingHost).includes(':')) throw new Error('Both debugging addresses must belong to the same Device; include the pairing port.');
      await core.pair(pairing.ip, pairing.port, code, adb, progress);
      return true;
    }));
    win.loadFile(page);
  });
  app.on('window-all-closed', () => { execFile(adbPath, ['-P', '5039', 'kill-server'], { timeout: 5000, windowsHide: true }, () => app.quit()); });
}
