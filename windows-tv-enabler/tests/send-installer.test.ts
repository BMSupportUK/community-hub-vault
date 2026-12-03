import { expect, test } from 'bun:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { sendInstaller, installOutcome } = require('../core.cjs');

const apk = () => (async () => new Response(new Uint8Array(60000))) as never;

function fakeAdb(installReply: string, had: boolean) {
  const calls: string[][] = [];
  const adb = async (a: string[]) => {
    calls.push(a);
    if (a[0] === 'devices') return 'List\n192.168.1.25:5555\tdevice\n';
    const cmd = a[3] || '';
    if (cmd.startsWith('pm path')) return had ? 'package:/data/app/x.apk' : '';
    if (cmd.startsWith('pm install')) return installReply;
    return '';
  };
  return { adb, calls };
}

test('install replies map to installed, updated, current or failure', () => {
  expect(installOutcome('Success', false)).toBe('installed');
  expect(installOutcome('Success', true)).toBe('updated');
  expect(installOutcome('Failure [INSTALL_FAILED_VERSION_DOWNGRADE]', true)).toBe('current');
  expect(installOutcome('Failure [INSTALL_FAILED_VERSION_DOWNGRADE]', false)).toBeNull();
  expect(installOutcome('Failure [INSTALL_FAILED_UPDATE_INCOMPATIBLE]', true)).toBeNull();
});

test('sends the installer, installs it and opens it on the TV', async () => {
  const { adb, calls } = fakeAdb('Success', false);
  const r = await sendInstaller('192.168.1.25', adb, () => {}, async () => {}, apk(), '/tmp/bm-send-' + Date.now());
  expect(r.outcome).toBe('installed');
  expect(calls.some(a => a[2] === 'push' && a[4] === '/data/local/tmp/bm-direct-install.apk')).toBe(true);
  expect(calls.some(a => a[3] === 'monkey -p uk.bmsupport.directinstall 1')).toBe(true);
});

test('a refused install reports a clear error and never opens the app', async () => {
  const { adb, calls } = fakeAdb('Failure [INSTALL_FAILED_UPDATE_INCOMPATIBLE]', true);
  await expect(sendInstaller('192.168.1.25', adb, () => {}, async () => {}, apk(), '/tmp/bm-send-f-' + Date.now())).rejects.toThrow('Uninstall BM Direct Install');
  expect(calls.some(a => (a[3] || '').startsWith('monkey'))).toBe(false);
});

test('a missing installer on the website stops before touching the TV', async () => {
  const { adb, calls } = fakeAdb('Success', false);
  const missing = (async () => new Response('no', { status: 404 })) as never;
  await expect(sendInstaller('192.168.1.25', adb, () => {}, async () => {}, missing, '/tmp/bm-send-m')).rejects.toThrow('isn\'t available');
  expect(calls.length).toBe(0);
});
