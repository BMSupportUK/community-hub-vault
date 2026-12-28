const {test,expect}=require('bun:test');
const core=require('../playback-core.cjs');
const {filterCatalog,hideChosen}=require('../parental.cjs');

test('films use only the provider added date, newest first, and skip missing dates',()=>{
 const items=[
  {id:'old',name:'Old',added:999999,providerAdded:100},
  {id:'new',name:'New',added:1,providerAdded:300},
  {id:'middle',name:'Middle',added:999998,providerAdded:200},
  {id:'unknown',name:'Unknown',added:999997,providerAdded:0},
 ];
 expect(core.recentItems(items,'film').map(i=>i.id)).toEqual(['new','middle','old']);
});

test('series uses website first-seen IDs and ignores episode modification dates',()=>{
 const items=[{id:'10',name:'Existing',added:999999},{id:'20',name:'New',added:1}];
 const out=core.recentItems(items,'series',[{id:'20',added:500}]);
 expect(out).toHaveLength(1);
 expect(out[0].id).toBe('20');
 expect(out[0].added).toBe(500);
});

test('recent categories are pinned and Movies and Series default to Recently Added',()=>{
 const data=core.withRecentlyAdded({categories:[{id:'1',name:'Drama'}],items:[]},'series',[]);
 expect(data.categories[0]).toEqual({id:core.RECENT_CATEGORY_ID,name:'Recently Added'});
 expect(core.defaultCategory(data.categories,'series')).toBe(core.RECENT_CATEGORY_ID);
 expect(core.defaultCategory(core.withRecentlyAdded({categories:[{id:'1',name:'Drama'}],items:[]},'film',[]).categories,'film')).toBe(core.RECENT_CATEGORY_ID);
 expect(core.pinRecentlyAdded([{id:'1',name:'Drama'},data.categories[0]]).map(c=>c.id)).toEqual([core.RECENT_CATEGORY_ID,'1']);
});

test('adult and parent-hidden titles stay out of the recent list',()=>{
 const data={categories:[{id:'1',name:'Adult'}],items:[{id:'1',category:'1',categoryName:'Adult'}],recent:[{id:'1',category:'1',categoryName:'Adult'},{id:'2',category:'2',categoryName:'Drama'}]};
 expect(filterCatalog(data,true).recent.map(i=>i.id)).toEqual(['2']);
 expect(hideChosen(data,['2']).recent.map(i=>i.id)).toEqual(['1']);
});
