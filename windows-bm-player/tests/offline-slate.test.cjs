const {test,expect}=require('bun:test');const r=require('../stream-recovery.cjs');
const silent={state:3,videoFrames:300,audioBuffers:0,hasAudio:false};
test('a silent picture is the Offline screen after 12s, then reopens every minute',()=>{
 const s={item:{kind:'live'}};
 expect(r.offlineSlate(s,silent,0)).toBe(null);
 expect(r.offlineSlate(s,silent,11000)).toBe(null);
 expect(r.offlineSlate(s,silent,12000)).toBe('offline');
 expect(r.offlineSlate(s,silent,60000)).toBe(null);
 expect(r.offlineSlate(s,silent,72000)).toBe('reopen');
 expect(r.offlineSlate(s,{state:3,videoFrames:600,audioBuffers:700,hasAudio:true},80000)).toBe('back');
});
test('a channel with sound is never offline',()=>{
 const s={item:{kind:'live'}};
 for(let t=0;t<60000;t+=1000)expect(r.offlineSlate(s,{state:3,videoFrames:t,audioBuffers:t,hasAudio:true},t)).toBe(null);
});
test('unknown sound state or catch up is never offline',()=>{
 const a={item:{kind:'live'}},b={item:{kind:'live'},catchup:true};
 for(let t=0;t<30000;t+=1000){expect(r.offlineSlate(a,{state:3,videoFrames:5,audioBuffers:0},t)).toBe(null);expect(r.offlineSlate(b,silent,t)).toBe(null);}
});
