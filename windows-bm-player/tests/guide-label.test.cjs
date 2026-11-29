const {test,expect}=require('bun:test');const {guideLabel}=require('../event-channel.cjs');
test('guide side column shows only the event number',()=>{expect(guideLabel('08 | 09:30 FIA WEC (28/11/2026)',7)).toBe('08');expect(guideLabel('Sky Sports Main Event',2)).toBe('3  Sky Sports Main Event');});
