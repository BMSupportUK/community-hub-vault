const { test, expect } = require('bun:test');
const core = require('../../windows-tv-enabler/core.cjs');
const { activateHelper } = require('../workflow.cjs');

test('a ready Device is opened once and its displayed code is read without another launch', async () => {
  const calls = [];
  const serial = '192.168.1.25:5555';
  const adb = async args => {
    calls.push(args);
    if (args[0] === 'devices') return `${serial}\tdevice\n`;
    const command = args[3] || '';
    if (command.startsWith('pm path')) return 'package:/installed';
    if (command === 'settings get secure enabled_accessibility_services') return core.SERVICE;
    if (command === 'settings get secure accessibility_enabled') return '1';
    if (command === 'getprop ro.product.manufacturer') return 'Amazon\n';
    if (command.startsWith('uiautomator dump')) return '<node text="482 913" package="uk.bmsupport.remote" />';
    return '';
  };
  const delay = async () => {};
  const result = await activateHelper('192.168.1.25', () => {}, {
    check: host => core.checkExisting(host, adb, () => {}, delay),
    installHelper: async () => { throw new Error('not needed'); },
    installControl: async () => { throw new Error('not needed'); },
    activate: async () => { throw new Error('not needed'); },
    open: host => core.openCodeApp(host, adb, () => {}, delay),
    readCode: host => core.readHelperCode(host, adb, () => {}, delay, { open: false }),
  });
  expect(result).toEqual({ ready: true, code: '482913' });
  expect(calls.filter(args => String(args[3] || '').startsWith('monkey -p uk.bmsupport.remote')).length).toBe(1);
});
