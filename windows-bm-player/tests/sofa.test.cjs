const {test,expect}=require('bun:test');
const sm=require('../search-match.cjs'),rs=require('../recent-searches.cjs'),cw=require('../continue-watching.cjs'),ts=require('../text-scale.cjs'),sc=require('../self-check.cjs');
const HOUR=3600000,NOW=1800000000000,DAY=86400000;

test('search: words in any order, accents and punctuation ignored',()=>{
 expect(sm.matches('Spider-Man: No Way Home','man spider')).toBe(true);
 expect(sm.matches('Spider-Man: No Way Home','spider batman')).toBe(false);
 expect(sm.matches('Amélie','amelie')).toBe(true);
 expect(sm.matches('Spider-Man','spiderman')).toBe(true);
 expect(sm.rank('UK: Sky Sports Main Event','sky sports main event')).toBe(sm.EXACT);
 expect(sm.rank('Heat','  ')).toBe(sm.NONE);
});
test('search: best matches come first',()=>{
 const items=['The Cheaters','Dead Heat','Heat Wave','Heat'].map(name=>({name}));
 expect(sm.search(items,'heat').map(i=>i.name)).toEqual(['Heat','Heat Wave','Dead Heat','The Cheaters']);
 expect(sm.search([{name:'NZ: Sky Sport 1'}],'sky sports',()=>true).length).toBe(1);
});
test('recent searches: last eight, newest first, no repeats, nothing while adult is unlocked',()=>{
 let saved=[];for(let i=1;i<=10;i++)saved=rs.add(saved,'search '+i,false);
 saved=rs.add(saved,'SEARCH 5',false);
 expect(saved.length).toBe(8);expect(saved[0]).toBe('SEARCH 5');expect(saved[1]).toBe('search 10');expect(saved.includes('search 5')).toBe(false);
 expect(rs.add(saved,'private search',true)).toEqual(saved);
 expect(rs.add(saved,'ab',false)).toEqual(saved);
});
test('continue watching: only unfinished films and episodes, newest first, at most twelve',()=>{
 const p={half:{position:HOUR/2,duration:HOUR},done:{position:HOUR*0.9,duration:HOUR},untouched:{position:0,duration:HOUR},seen:{position:60000,duration:HOUR,watched:true},ep:{position:60000,duration:HOUR}};
 const recent=[{kind:'film',id:'half'},{kind:'episode',id:'ep'},{kind:'film',id:'done'},{kind:'film',id:'untouched'},{kind:'live',id:'half'},{kind:'catchup',id:'half'},{kind:'film',id:'seen'}];
 expect(cw.pick(recent,i=>p[i.id]).map(x=>x.item.kind+':'+x.item.id)).toEqual(['film:half','episode:ep']);
 const many=Array.from({length:20},(_,i)=>({kind:'film',id:'f'+i}));
 expect(cw.pick(many,()=>p.half).length).toBe(12);
 expect(cw.pick([{kind:'film',id:'adult'},{kind:'film',id:'ok'}],()=>p.half,{},i=>i.id!=='adult').map(x=>x.item.id)).toEqual(['ok']);
});
test('continue watching: a removed item stays away until it is watched again',()=>{
 const recent=[{kind:'film',id:'a'}];
 expect(cw.pick(recent,()=>({position:HOUR/2,duration:HOUR}),{'film:a':HOUR/2}).length).toBe(0);
 expect(cw.pick(recent,()=>({position:HOUR/2+60000,duration:HOUR}),{'film:a':HOUR/2}).length).toBe(1);
 expect(cw.left(22*60000,HOUR)).toBe('38 min left');expect(cw.left(0,72*60000)).toBe('1 h 12 min left');expect(cw.left(HOUR-20000,HOUR)).toBe('Under a minute left');
});
test('text size: standard leaves the app as it was',()=>{
 expect(ts.factor('standard')).toBe(1);expect(ts.factor(undefined)).toBe(1);expect(ts.factor('large')).toBe(1.15);expect(ts.factor('xlarge')).toBe(1.3);
 expect(ts.strong('strong')).toBe(true);expect(ts.strong(undefined)).toBe(false);
});
const good=()=>[sc.internet(true),sc.website(true),sc.service(true,true,NOW+90*DAY,NOW),sc.speed(20,60000),sc.vpn(true,false),sc.device(900,4000,'0.4.174','',false)];
const withRow=(at,row)=>{const rows=good();rows[at]=row;return sc.verdict(rows);};
test('self-check: verdict names the first real problem',()=>{
 expect(sc.verdict(good()).startsWith('Everything looks fine.')).toBe(true);
 const off=good();off[0]=sc.internet(false);off[1]=sc.website(false);off[2]=sc.service(false,false,0,NOW);
 expect(sc.verdict(off)).toBe("Your internet isn't connected. Check your Wi-Fi or cable, then try again.");
 expect(withRow(2,sc.service(false,false,0,NOW)).startsWith("The TV service isn't answering right now. This is not your internet")).toBe(true);
 expect(withRow(2,sc.service(true,false,0,NOW)).startsWith("Your service login wasn't accepted.")).toBe(true);
 expect(withRow(2,sc.service(true,true,NOW-DAY,NOW)).startsWith('Your subscription ended on ')).toBe(true);
 expect(sc.speed(30,2000).status).toBe('fail');expect(sc.speed(30,5000).status).toBe('warn');expect(sc.speed(30,12000).status).toBe('ok');
 expect(withRow(3,sc.speed(30,5000)).startsWith('Your internet is too slow for HD channels')).toBe(true);
});
test('self-check: the report carries only fixed check names and capped notes',()=>{
 const r=sc.report([...good(),{id:'address',status:'ok',note:'http://x'}],'Windows','0.4.174');
 expect(r.action).toBe('self_check');expect(r.checks.map(c=>c.id)).toEqual(sc.ORDER);
 expect(JSON.stringify(r).includes('http')).toBe(false);
});
test('search: adult categories are hidden with no PIN set, and shown only once the PIN is entered',()=>{
 const p=require('../parental.cjs'),data={categories:[{id:'1',name:'UK | Films'},{id:'2',name:'Adults 18+'}],items:[{name:'Heat',category:'1'},{name:'Heat XXX',category:'2'}]};
 const names=(locked,unlocked)=>p.filterCatalog(data,p.searchHidesAdult(locked,unlocked)).items.map(i=>i.name);
 expect(names(false,false)).toEqual(['Heat']);
 expect(names(true,false)).toEqual(['Heat']);
 expect(names(false,true)).toEqual(['Heat','Heat XXX']);
});
