const { app, BrowserWindow, ipcMain, powerSaveBlocker } = require('electron');
// Stops the PC sleeping while the app works with the TV, so installs and the TV's final screen always finish.
let awakeId = null;
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { execFile } = require('node:child_process');
const { adbTimeout, refreshConnection, pair, report, readHelperCode, showTvCode, checkExisting, installHelper, installControl, installOurApps, listOurApps, activate, openCodeApp, requestConfirmCode, loginWithPin, setEnablerToken, logSelfInstall, staffHelp, redeemHandoff } = require('../core.cjs');
const { scan } = require('../discovery.cjs');
let window; let busy = false;
const page = path.join(__dirname, '..', 'dist', 'index.html');
const trusted = event => event.sender === window?.webContents && event.senderFrame?.url === pathToFileURL(page).href;

function adb(args) {
  const keys = path.join(app.getPath('userData'), 'adb'); fs.mkdirSync(keys, { recursive: true });
  const executable = path.join(__dirname, '..', 'tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
  return new Promise((resolve, reject) => execFile(executable, ['-P', '5038', ...args], {
    windowsHide: true, timeout: adbTimeout(args), maxBuffer: 1024 * 1024,
    env: { ...process.env, ANDROID_USER_HOME: keys, ADB_VENDOR_KEYS: path.join(keys, 'adbkey') },
  }, (error, stdout, stderr) => {
    if (error) reject(new Error(`Could not communicate with the TV. Check its address and ADB debugging switch. ${stderr?.trim().slice(0, 200) || ''}`));
    else resolve(stdout);
  }));
}

const say = text => { if (window && !window.isDestroyed()) window.webContents.send('bm:progress', text); };
const tempDir = () => path.join(app.getPath('temp'), 'bm-tv-enabler');

/** One guarded task at a time, only from our own window. */
function task(handler) {
  return async (event, ...args) => {
    if (!trusted(event) || busy) throw new Error('Another task is already running.');
    busy = true;
    try { return await handler(...args); }
    finally { busy = false; }
  };
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.focus(); } });
  app.whenReady().then(() => {
    window = new BrowserWindow({ width: 860, height: 880, minWidth: 620, minHeight: 640, backgroundColor: '#10101a', title: 'BM Support Installer', autoHideMenuBar: true, icon: path.join(__dirname, '..', 'build.ico'),
      webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, additionalArguments: [`--bm-version=${app.getVersion()}`] } });
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', event => event.preventDefault());
    ipcMain.handle('bm:login', task(async pin => { const r = await loginWithPin(pin); setEnablerToken(r.token); return r; }));
    ipcMain.handle('bm:set-token', (_e, token) => { setEnablerToken(token); return true; });
    ipcMain.handle('bm:refresh', task(async (address, token) => {
      let referenceUsed = false, expired = false;
      const done = await refreshConnection(address, token, adb, say, undefined, undefined, used => { referenceUsed = used; }, () => { expired = true; });
      return { done, referenceUsed, expired };
    }));
    ipcMain.handle('bm:scan', task(type => scan(type === 'android' || type === 'all' ? type : 'amazon')));
    ipcMain.handle('bm:show-code', task((address, code) => showTvCode(address, code, adb, say)));
    ipcMain.handle('bm:link-report', task(async (code, checks, device, address) => report(code, checks, device, undefined, await readHelperCode(address, adb, say))));
    ipcMain.handle('bm:pair', task((ip, pairPort, code) => pair(ip, pairPort, code, adb, say)));
    ipcMain.handle('bm:check', task(address => checkExisting(address, adb, say)));
    ipcMain.handle('bm:install-helper', task(address => installHelper(address, adb, say, undefined, undefined, tempDir())));
    ipcMain.handle('bm:install-control', task(address => installControl(address, adb, say, undefined, undefined, tempDir())));
    ipcMain.handle('bm:list-apps', task(address => listOurApps(address, adb, say)));
    ipcMain.handle('bm:send-installer', task(address => require('../core.cjs').sendInstaller(address, adb, say, undefined, undefined, tempDir())));
    ipcMain.handle('bm:install-apps', task((address, only) => installOurApps(address, adb, say, undefined, undefined, tempDir(), Array.isArray(only) ? only.filter(p => typeof p === 'string') : null)));
    ipcMain.handle('bm:activate', task(address => activate(address, adb, say)));
    ipcMain.handle('bm:open-code-app', task(address => openCodeApp(address, adb, say)));
    ipcMain.handle('bm:office-open', task(async () => (await staffHelp({ mode: 'check' })).open === true));
    ipcMain.handle('bm:staff-ticket', task(async (shareToken, device, apps, ticketId) => staffHelp({ mode: 'create', shareToken, device, apps: Array.isArray(apps) ? apps.filter(a => typeof a === 'string').slice(0, 40) : [], ...(typeof ticketId === 'string' && ticketId ? { ticketId } : {}) })));
    ipcMain.handle('bm:handoff', task(async (code) => redeemHandoff(code)));
    ipcMain.handle('bm:ticket-support', task((ticketId, token) => require('../core.cjs').ticketSupport(ticketId, token)));
    ipcMain.handle('bm:keep-awake', (_e, on) => {
      if (on && awakeId === null) awakeId = powerSaveBlocker.start('prevent-app-suspension');
      else if (!on && awakeId !== null) { powerSaveBlocker.stop(awakeId); awakeId = null; }
      return true;
    });
    ipcMain.handle('bm:self-install', task(async (token, apps, tvAddress) => logSelfInstall(token, apps, tvAddress)));
    ipcMain.handle('bm:confirm-code', task(async (checks, device, address, kind) => requestConfirmCode(checks, device, undefined, kind === 'install' ? null : (address ? await readHelperCode(address, adb, say) : null), true, kind === 'install' ? 'install' : 'share')));
    window.loadFile(page);
  });
  app.on('window-all-closed', () => {
    execFile(path.join(__dirname, '..', 'tools', process.platform === 'win32' ? 'adb.exe' : 'adb'), ['-P', '5038', 'kill-server'], { windowsHide: true, timeout: 5000 }, () => app.quit());
  });
}
