const {test,expect}=require('bun:test');
const {counter,readText,detail}=require('../playlist-download.cjs');
test('received counts advance before the catalogue ends, ignoring nested and quoted braces',()=>{
 const m=counter();expect(m.push(Buffer.from('[{"name":"brace } and \\" quote","nested":{"x":1}} ,')).count).toBe(1);
 expect(m.push(Buffer.from('{"name":"next","array":[{"x":2}]}')).count).toBe(2);
 expect(m.push(Buffer.from(']')).count).toBe(2);
 expect(detail({count:1204,bytes:1048576},'channels')).toBe('1,204 channels received · 1.00 MB downloaded');
});
test('streamed response emits real received counts and preserves UTF-8 JSON',async()=>{
 const states=[],raw='[{"name":"Café"},{"name":"Second"}]',data=Buffer.from(raw);
 const stream=new ReadableStream({start(c){for(const byte of data)c.enqueue(Uint8Array.of(byte));c.close();}});
 expect(await readText(new Response(stream),s=>states.push(s))).toBe(raw);
 expect(states[0]).toEqual({count:0,bytes:0});expect(states.at(-1)).toEqual({count:2,bytes:data.length});
 expect(states.some(s=>s.bytes>0&&s.bytes<data.length)).toBe(true);
});
test('a completed item is announced while the response is still downloading',async()=>{
 let controller,resolve;const first=new Promise(r=>resolve=r),states=[];
 const stream=new ReadableStream({start(c){controller=c;c.enqueue(Buffer.from('[{"name":"First"},'));}});
 const result=readText(new Response(stream),s=>{states.push(s);if(s.count===1)resolve();});
 await first;expect(states.at(-1).count).toBe(1);
 controller.enqueue(Buffer.from('{"name":"Second"}]'));controller.close();
 expect(JSON.parse(await result).length).toBe(2);expect(states.at(-1).count).toBe(2);
});