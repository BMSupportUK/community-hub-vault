const { test, expect } = require('bun:test');
const { activateHelper, validHost } = require('../workflow.cjs');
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
