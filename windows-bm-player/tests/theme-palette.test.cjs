const {test,expect}=require('bun:test');
const {palette,appStyle,contrast}=require('../theme.cjs');
const selected=accent=>({id:'selected',accent});
test('standard, missing and invalid colours reset every menu token',()=>{
 const original=appStyle(null);
 for(const theme of [null,{},selected('red;}'),selected(null)])expect(appStyle(theme)).toEqual(original);
 expect(palette(null).surface).toBe('#16213a');
 expect(palette(null).background).toBe('#0b1220');
});
test('pink, blue, red, gold and dark themes retain readable controls and focus',()=>{
 for(const colour of ['#D488A8','#668EB4','#A66560','#B8963F','#111111','#FFFFFF','#000000']){
 const p=palette(selected(colour));
 expect(p.surface).not.toBe('#16213a');
 expect(p.background).toBe('#0b1220');
 expect(contrast(p.accent,p.surface)).toBeGreaterThanOrEqual(3);
 expect(contrast(p.accent,p.raised)).toBeGreaterThanOrEqual(3);
 expect(contrast(p.accent,p.accentForeground)).toBeGreaterThanOrEqual(4.5);
 expect(contrast('#f1f5f9',p.surface)).toBeGreaterThanOrEqual(4.5);
 expect(contrast(p.muted,p.raised)).toBeGreaterThanOrEqual(4.5);
 expect(contrast(p.textAccent,p.raised)).toBeGreaterThanOrEqual(4.5);
 }
});
test('switching themes and returning to standard does not retain the last tint',()=>{
 const pink=appStyle(selected('#D488A8')),blue=appStyle(selected('#668EB4'));
 expect(pink['--surface']).not.toBe(blue['--surface']);
 expect(appStyle(null)['--surface']).toBe('#16213a');
 expect(Object.keys(pink).sort()).toEqual(Object.keys(appStyle(null)).sort());
});
