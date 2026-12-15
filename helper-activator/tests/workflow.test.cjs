const { test, expect } = require('bun:test');
const { activateHelper, validHost, adbOutcome, deviceWording } = require('../workflow.cjs');
const full = { adb:true, helper:true, control:true, accessibility:true };
function fixture(initial = {}, final = full, code = '246810') {
 const calls = []; let reads = 0;
 const deps = Object.fromEntries(['check','installHelper','installControl','activate','open','readCode'].map(name => [name, async host => {
  calls.push(name); if(name === 'check') return reads++ ? final : initial;
  if(name === 'readCode') return code;
 }]));
 return { calls, deps };
}
test('missing setup installs both parts, enables control and verifies before opening the staff code', async () => {
 const {calls,deps} = fixture();
 expect(await activateHelper('192.168.1.25',()=>{},deps)).toEqual({ready:true,code:'246810'});
 expect(calls).toEqual(['check','installHelper','installControl','activate','check','open','readCode']);
});
test('an already-ready Device skips installs and permission changes', async () => {
 const {calls,deps} = fixture(full);
 expect((await activateHelper('192.168.1.25:41235',()=>{},deps)).ready).toBe(true);
 expect(calls).toEqual(['check','open','readCode']);
});
test('failed permission verification never exposes a code or says ready', async () => {
 const {calls,deps} = fixture({}, {...full,accessibility:false});
 await expect(activateHelper('192.168.1.25',()=>{},deps)).rejects.toThrow('not confirmed full remote control');
 expect(calls).not.toContain('open'); expect(calls).not.toContain('readCode');
});
test('debugging refusal stops before installations or permission writes', async () => {
 const {calls,deps} = fixture(); deps.check = async()=>{calls.push('check');throw new Error('Device refused debugging');};
 await expect(activateHelper('192.168.1.25',()=>{},deps)).rejects.toThrow('refused debugging');
 expect(calls).toEqual(['check']);
});
test('failed installation stops activation and does not claim success', async () => {
 const {calls,deps} = fixture(); deps.installHelper = async()=>{calls.push('installHelper');throw new Error('install failed');};
 await expect(activateHelper('192.168.1.25',()=>{},deps)).rejects.toThrow('install failed');
 expect(calls).toEqual(['check','installHelper']);
});
test('a code that cannot be read is not invented; verified Device remains ready for reading on screen', async()=>{
 const {deps} = fixture(full,full,null);
 expect(await activateHelper('192.168.1.25',()=>{},deps)).toEqual({ready:true,code:null});
});
test('invalid and non-private targets never run a Device command', async()=>{
 for(const host of ['8.8.8.8','127.0.0.1','192.168.1.25;reboot','192.168.1.25:0','192.168.1.25:65536','192.168.1.999']) {
  const {calls,deps} = fixture(); expect(validHost(host)).toBe(false);
  await expect(activateHelper(host,()=>{},deps)).rejects.toThrow('private IP');expect(calls).toHaveLength(0);
 }
});

const exit = (code, extra = {}) => Object.assign(new Error('Command failed'), { code, ...extra });
test('a Device answering that an app is not installed yet is read as an answer, not a lost connection', () => {
 expect(adbOutcome(['-s','192.168.0.149:5555','shell','pm path uk.bmsupport.remote'], exit(1), '', '')).toEqual({ ok:true, output:'' });
 expect(adbOutcome(['-s','192.168.0.149:5555','shell','settings get secure x'], null, 'null\n', '')).toEqual({ ok:true, output:'null\n' });
});
test('real link faults stop setup and say why', () => {
 const lost = adbOutcome(['-s','192.168.0.149:5555','shell','pm path x'], exit(1), '', "adb: device '192.168.0.149:5555' not found");
 expect(lost.ok).toBe(false); expect(lost.message).toContain('not found');
 expect(adbOutcome(['-s','h','shell','x'], exit(1), '', 'error: device offline').ok).toBe(false);
 expect(adbOutcome(['-s','h','shell','x'], exit(1), '', 'error: device unauthorized.').message).toContain('choose Allow');
 expect(adbOutcome(['-s','h','push','a','b'], exit(1), '', 'adb: error: failed to copy').ok).toBe(false);
 expect(adbOutcome(['devices'], exit('ENOENT'), '', '').message).toContain('could not start');
 expect(adbOutcome(['-s','h','shell','x'], exit(null, { killed:true, signal:'SIGTERM' }), '', '').message).toContain('did not answer in time');
});
test('a refused connection attempt is left for the approval wait to report', () => {
 expect(adbOutcome(['connect','192.168.0.149:5555'], exit(1), "failed to connect to '192.168.0.149:5555'", '').ok).toBe(true);
});
test('customers always read Device, while product names keep TV', () => {
 expect(deviceWording('Look at the TV, then press Allow on the TV.')).toBe('Look at the Device, then press Allow on the Device.');
 expect(deviceWording('ADB debugging on Fire TV, Network debugging on Android / Google TV')).toBe('ADB debugging on Fire TV, Network debugging on Android / Google TV');
});
