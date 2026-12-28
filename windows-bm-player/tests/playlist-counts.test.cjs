const {test,expect}=require('bun:test');
const {thousands,countLine}=require('../playback-core.cjs');

test('finished sections read as thousands beside their own name',()=>{
 expect(thousands(1204)).toBe('1,204');
 expect(thousands(6804)).toBe('6,804');
 expect(thousands(7)).toBe('7');
 expect(countLine([{n:1204,word:'channels'},{n:8432,word:'films'}])).toBe('1,204 channels · 8,432 films');
});

test('an update that has finished nothing yet shows no numbers',()=>{
 expect(countLine([])).toBe('');
 expect(countLine([{n:0,word:'channels'}])).toBe('0 channels');
 expect(countLine([{n:NaN,word:'films'},null,{n:5,word:''}])).toBe('');
});
