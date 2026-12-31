import {describe,test,expect} from 'bun:test';
import {contentDetails} from '../src/lib/talk-content-details';
import {readTalkContentDetails} from '../src/lib/talk-content-details.server';
const id='00000000-0000-4000-8000-000000000001';
function db(key:string|null,error:unknown=null){const calls:string[]=[];const q:any={select:()=>q,eq:()=>q,gt:(field:string)=>{calls.push(field);return q;},maybeSingle:async()=>({data:key?{announcement_key:key}:null,error})};return {client:{from:()=>q} as any,calls};}
describe('Talk poster details',()=>{
  test('returns synopsis and cast only, with markup and URLs removed',()=>{
    expect(contentDetails({info:{plot:'<p>A story &amp; adventure.</p> https://host/movie/private/password/123',cast:'Actor A, Actor B',password:'private'},movie_data:{stream:'secret'}})).toEqual({synopsis:'A story & adventure.',cast:'Actor A, Actor B'});
  });
  test('missing provider information stays empty rather than invented',()=>{expect(contentDetails({})).toEqual({synopsis:'',cast:''});});
  test('film details use the ID from the authorized poster',async()=>{
    const f=db('film:42');let request:unknown;
    expect(await readTalkContentDetails(id,f.client,async(action,params)=>{request={action,params};return {info:{plot:'Film story',cast:'Film actor'}};})).toEqual({synopsis:'Film story',cast:'Film actor'});
    expect(request).toEqual({action:'get_vod_info',params:{vod_id:'42'}});expect(f.calls).toEqual(['expires_at']);
  });
  test('both series and episode posters open series details',async()=>{
    for(const key of ['series:42','episodes:42:'+'a'.repeat(32)]){const f=db(key);let request:unknown;await readTalkContentDetails(id,f.client,async(action,params)=>{request={action,params};return {};});expect(request).toEqual({action:'get_series_info',params:{series_id:'42'}});}
  });
  test('denied, expired or missing poster never reads provider details',async()=>{
    for(const f of [db(null),db('film:42','denied')]){let called=false;await expect(readTalkContentDetails(id,f.client,async()=>{called=true;return {};})).rejects.toThrow('no longer available');expect(called).toBe(false);}
  });
  test('malformed poster identity is rejected before provider access',async()=>{let called=false;await expect(readTalkContentDetails(id,db('film:../../password').client,async()=>{called=true;return {};})).rejects.toThrow('no longer available');expect(called).toBe(false);});
  test('provider failures return a safe error with no private request details',async()=>{await expect(readTalkContentDetails(id,db('film:42').client,async()=>{throw new Error('private password');})).rejects.toThrow('Details could not be loaded. Please try again.');});
});