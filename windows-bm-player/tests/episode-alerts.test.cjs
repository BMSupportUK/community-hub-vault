const {test,expect}=require('bun:test');
const alerts=require('../episode-alerts.cjs');
const episode=(id,episode_num,title)=>({id,episode_num,title});
const response=(season,rows)=>({episodes:{[season]:rows}});

test('the first favourite-series read is a quiet baseline',()=>{
 const first=alerts.compare(null,response('1',[episode('a','1','Pilot')]));
 expect(first.baseline).toBe(true);expect(first.added).toEqual([]);
 expect(alerts.compare(first.state,response('1',[episode('a','1','Pilot')])).added).toEqual([]);
});

test('an empty first reply leaves the baseline unset instead of creating a backlog',()=>{
 const empty=alerts.compare(null,{episodes:{}});
 expect(empty.save).toBe(false);expect(empty.baseline).toBe(false);
 const restored=alerts.compare(empty.state,response('1',[episode('a','1','Pilot')]));
 expect(restored.baseline).toBe(true);expect(restored.added).toEqual([]);
});

test('a newly appearing episode alerts once with its season and number',()=>{
 const first=alerts.compare(null,response('1',[episode('a','1','Pilot')]));
 const second=alerts.compare(first.state,response('1',[episode('a','1','Pilot'),episode('b','2','Next')]));
 expect(second.added.map(alerts.label)).toEqual(['Season 1 · Episode 2 — Next']);
 expect(alerts.compare(second.state,response('1',[episode('a','1','Pilot'),episode('b','2','Next')])).added).toEqual([]);
});

test('a provider id or title change is not a new episode in the same slot',()=>{
 const first=alerts.compare(null,response('01',[episode('old','01','Old title')]));
 const second=alerts.compare(first.state,response('1',[episode('replacement','1','Renamed title')]));
 expect(second.added).toEqual([]);
});

test('several new episodes are grouped into one summary',()=>{
 const first=alerts.compare(null,response('2',[episode('a','1','One')]));
 const second=alerts.compare(first.state,response('2',[episode('a','1','One'),episode('b','2','Two'),episode('c','3','Three'),episode('d','4','Four'),episode('e','5','Five')]));
 expect(second.added).toHaveLength(4);expect(alerts.heading(second.added.length)).toBe('4 new episodes');
 expect(alerts.summary('Example',second.added)).toContain('+ 1 more');
});

test('a temporary empty provider reply does not erase episode history',()=>{
 const first=alerts.compare(null,response('1',[episode('a','1','Pilot')]));
 const empty=alerts.compare(first.state,{episodes:{}});
 expect(empty.save).toBe(false);expect(empty.added).toEqual([]);
 const restored=alerts.compare(empty.state,response('1',[episode('a','1','Pilot'),episode('b','2','Two')]));
 expect(restored.added.map(alerts.label)).toEqual(['Season 1 · Episode 2 — Two']);
});

test('episodes without numbers use stable provider ids',()=>{
 const first=alerts.compare(null,response('0',[episode('stable-one','','Special')]));
 const second=alerts.compare(first.state,response('0',[episode('stable-one','','Special'),episode('stable-two','','Another special')]));
 expect(second.added.map(alerts.label)).toEqual(['Another special']);
});

test('favourite checks rotate in bounded batches and ignore other media',()=>{
 const favourites=Array.from({length:15},(_,i)=>({kind:'series',id:'s'+i,name:'Series '+i}));
 favourites.push({kind:'film',id:'film'});
 const first=alerts.batch(favourites,0),second=alerts.batch(favourites,first.nextOffset);
 expect(first.items).toHaveLength(alerts.MAX_SERIES_PER_CHECK);
 expect(second.items.map(item=>item.id)).toEqual(['s12','s13','s14']);expect(second.nextOffset).toBe(0);
});
