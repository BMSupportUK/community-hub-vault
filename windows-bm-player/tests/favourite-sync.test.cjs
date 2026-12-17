const {test,expect}=require('bun:test');
const sync=require('../favourite-sync.cjs');
const favourite=(kind,id,name)=>({kind,id,name});

test('a reinstall restores account favourites into empty local storage',()=>{
 const result=sync.reconcile({remote:[favourite('series','s1','Saved series')],local:[],stored:true,first:true,localChanged:false});
 expect(result.items).toEqual([favourite('series','s1','Saved series')]);expect(result.push).toBe(false);
});

test('first restore retains local offline additions without duplicating remote items',()=>{
 const result=sync.reconcile({remote:[favourite('series','s1','Remote')],local:[favourite('series','s1','Old local'),favourite('film','f1','Offline film')],stored:true,first:true,localChanged:false});
 expect(result.items).toEqual([favourite('series','s1','Remote'),favourite('film','f1','Offline film')]);expect(result.push).toBe(true);
});

test('a slow response cannot overwrite a newer local addition or removal',()=>{
 const added=sync.reconcile({remote:[favourite('series','old','Saved')],local:[favourite('series','old','Saved'),favourite('series','new','Just added')],before:[favourite('series','old','Saved')],stored:true,first:false,localChanged:true});
 expect(added.items).toEqual([favourite('series','old','Saved'),favourite('series','new','Just added')]);expect(added.push).toBe(true);
 const removed=sync.reconcile({remote:[favourite('series','old','Old reply')],local:[],before:[favourite('series','old','Old reply')],stored:true,first:false,localChanged:true});
 expect(removed.items).toEqual([]);expect(removed.push).toBe(true);
});

test('a favourite added while a reinstall is still restoring keeps the whole account copy',()=>{
 const result=sync.reconcile({remote:[favourite('series','s1','Saved one'),favourite('film','f1','Saved two')],local:[favourite('live','9','Just added')],before:[],stored:true,first:true,localChanged:true});
 expect(result.items).toEqual([favourite('series','s1','Saved one'),favourite('film','f1','Saved two'),favourite('live','9','Just added')]);expect(result.push).toBe(true);
});

test('no account copy preserves local favourites without writing an empty row',()=>{
 expect(sync.reconcile({remote:[],local:[favourite('live','1','Channel')],stored:false,first:true,localChanged:false})).toEqual({items:[favourite('live','1','Channel')],push:true});
 expect(sync.reconcile({remote:[],local:[],stored:false,first:true,localChanged:false}).push).toBe(false);
});

test('sync completion is remembered independently and privately for each login',()=>{
 const store={favSynced:true};
 expect(sync.firstSync(store,'ViewerOne')).toBe(true);
 sync.markSynced(store,'ViewerOne');
 expect(sync.firstSync(store,'ViewerOne')).toBe(false);expect(sync.firstSync(store,'ViewerTwo')).toBe(true);
 expect(Object.keys(store.favSyncedFor)[0]).toHaveLength(64);expect(Object.keys(store.favSyncedFor)[0]).not.toContain('ViewerOne');
 expect(store.favSynced).toBeUndefined();
});
