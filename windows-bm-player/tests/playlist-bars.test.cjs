const {test,expect}=require('bun:test');
const b=require('../playlist-bars.cjs');
const row=(state,received,previous,extra={})=>Object.assign(b.row('film','Films','films',previous),{state,received,bytes:received*1000},extra);

test('a section bar fills against last time\'s count',()=>{
 expect(b.fraction(row('downloading',5000,10000))).toBeCloseTo(0.5,2);
 expect(b.fraction(row('downloading',2500,10000))).toBeLessThan(b.fraction(row('downloading',5000,10000)));
 expect(b.indeterminate(row('downloading',5000,10000))).toBe(false);
});
test('it never reaches full before the section finishes',()=>{
 expect(b.fraction(row('downloading',50000,10000))).toBe(b.CAP);
 expect(b.fraction(row('done',50000,10000))).toBe(1);
});
test('a first ever update sweeps instead of guessing',()=>{
 expect(b.indeterminate(row('downloading',300,0))).toBe(true);
 expect(b.indeterminate(row('waiting',0,0))).toBe(false);
 expect(b.indeterminate(row('done',300,0))).toBe(false);
});
test('waiting and failed bars are empty',()=>{
 expect(b.fraction(row('waiting',0,500))).toBe(0);
 expect(b.fraction(row('failed',400,500))).toBe(0);
});
test('wording follows the state',()=>{
 expect(b.text(row('waiting',0,0))).toBe('Waiting…');
 expect(b.text(row('downloading',0,0))).toBe('Starting…');
 expect(b.text(row('downloading',8214,9000,{bytes:32715571}))).toBe('8,214 films · 31.20 MB');
 expect(b.text(row('done',1,1,{total:12480}))).toBe('✓ 12,480 films');
 expect(b.text(row('failed',0,0))).toBe("Couldn't update");
});
test('the overall bar is the average and full only when every section is dealt with',()=>{
 const done=row('done',10,10),half=row('downloading',5000,10000),wait=row('waiting',0,10);
 expect(b.overall([done,half,wait])).toBeCloseTo(0.5,2);
 expect(b.overall([done,row('preparing',1,1)])).toBeLessThan(1);
 expect(b.overall([done,row('failed',0,0)])).toBe(1);
});
test('the renderer gets one drawable row per section',()=>{
 const v=b.view([row('downloading',5000,10000),b.row('series','Series','series',0)]);
 expect(v.map(x=>x.label)).toEqual(['Films','Series']);
 expect(v[1]).toMatchObject({state:'waiting',fraction:0,text:'Waiting…',indeterminate:false});
});
