import {describe,expect,test} from 'bun:test';
import {refreshContentCatalog,checkEpisodeBatch,episodeCheckBatches,cleanupContentPosts} from '../src/lib/talk-new-content.server';
function fakeDb(baseline:string|null=null) {
  const seen=new Set<string>(),posts:string[]=[],updates:Array<{table:string;values:any}>=[];
  const state={baseline_at:baseline,last_count:0,checked_at:null as string|null};let fail=false;
  const db={from:(table:string)=>{let values:any;const q:any={select:()=>q,eq:()=>q,in:()=>q,order:()=>q,limit:()=>q,update:(v:any)=>{values=v;return q;},delete:()=>q,lte:()=>q,single:async()=>({data:state,error:null}),then:(resolve:any)=>{if(values){updates.push({table,values});if(table==='talk_content_catalog_state')Object.assign(state,values);}return Promise.resolve({data:[],error:null}).then(resolve);}};return q;},rpc:async(name:string,args?:Record<string,unknown>)=>{
    if(fail)return {data:null,error:'Write failed'};
    let posted=0;if(name==='talk_content_ingest')for(const row of args?.['_rows'] as Array<{id:string}>){if(!seen.has(row.id)){seen.add(row.id);if(!args?.['_baseline']){posts.push(row.id);posted++;}}}
    return {data:posted,error:null};
  }};
  return {db,seen,posts,state,updates,setFail:()=>{fail=true;}};
}
const source=(rows:Array<Record<string,unknown>>)=>async(action:string)=>action.includes('categories')?[{category_id:1,category_name:'Films'}]:rows;
const film=(id:number)=>({stream_id:id,name:`Film ${id}`,category_id:1});
describe('poster catalogue refresh',()=>{
  test('first catalogue posts nothing; one new title posts once across retries',async()=>{
    const f=fakeDb();expect((await refreshContentCatalog('film',f.db,source([film(1),film(2),film(3),film(4),film(5)]))).baseline).toBe(true);expect(f.posts).toEqual([]);
    const next=source([film(1),film(2),film(3),film(4),film(5),film(6)]);
    expect((await refreshContentCatalog('film',f.db,next)).posted).toBe(1);expect((await refreshContentCatalog('film',f.db,next)).posted).toBe(0);expect(f.posts).toEqual(['6']);
  });
  test('failed writes cannot mark catalogue as successfully baselined',async()=>{
    const f=fakeDb();f.setFail();await expect(refreshContentCatalog('film',f.db,source([film(1)]))).rejects.toThrow('Cannot save');expect(f.state.baseline_at).toBeNull();
  });
  test('empty catalogue preserves prior state and posts',async()=>{
    const f=fakeDb('existing');await expect(refreshContentCatalog('film',f.db,source([]))).rejects.toThrow();expect(f.updates).toEqual([]);expect(f.posts).toEqual([]);
  });
  test('failed series catalogue skips all episode announcements in that run',async()=>{
    expect(await episodeCheckBatches(undefined,true)).toEqual([]);
  });
  test('empty episode replies preserve the baseline and advance queue progress',async()=>{
    const f=fakeDb();const result=await checkEpisodeBatch(['1'],f.db,async()=>({episodes:{}}));expect(result).toEqual({checked:0,posted:0,failed:1});expect(f.updates[0]?.values.episodes_checked_at).toBeString();
  });
  test('episode batch is bounded at ten series',async()=>{
    const f=fakeDb();await expect(checkEpisodeBatch(Array(11).fill('1'),f.db)).rejects.toThrow('too large');
  });
  test('cleanup targets automatic posts only and their expiry field',async()=>{
    const calls:string[]=[];const db:any={from:(table:string)=>{calls.push(table);return {delete:()=>({lte:(field:string)=>{calls.push(field);return Promise.resolve({error:null});}})};}};
    await cleanupContentPosts(db);expect(calls).toEqual(['talk_content_announcements','expires_at']);
  });
});
