import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { tvAdditionCatalog } from '../src/lib/new-content-tv';
import { currentNewContent, newContentCutoff } from '../src/lib/new-content-expiry';
test('TV additions include their actual category and exclude adult/unmapped channels', () => {
  expect(tvAdditionCatalog([{stream_id:1,name:'Sport One',category_id:10},{stream_id:2,name:'Hidden',category_id:11},{stream_id:3,name:'Unknown',category_id:99}], [{category_id:10,category_name:'Sports'},{category_id:11,category_name:'Adult'}])).toEqual([{kind:'category',id:'10',title:'Sports',category:'Sports'},{kind:'channel',id:'1',title:'Sport One',category:'Sports'}]);
});
test('TV notices disappear at exactly seven days; editing cannot extend them', () => {
  const now=Date.parse('2027-01-02T10:45:00Z');
  const posts=[{created_at:'2026-12-26T10:45:00Z',updated_at:'2027-01-02T10:44:00Z'},{created_at:'2026-12-26T10:45:01Z',updated_at:''}];
  expect(newContentCutoff(now)).toBe('2026-12-26T10:45:00.000Z');
  expect(currentNewContent(posts,now)).toEqual([posts[1]!]);
});
test('TV ingest is quiet initially, posts additions once and cleanup preserves actual catalogue',async()=>{
  const db=new PGlite();
  try {
    await db.exec(`CREATE ROLE service_role; CREATE ROLE anon; CREATE ROLE authenticated; CREATE TABLE public.new_content_posts(id uuid DEFAULT gen_random_uuid(),kind text,title text,description text,created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now());`);
    await db.exec(readFileSync('drizzle/migrations/0455_new_content_tv_automation.sql','utf8'));
    const first=[{kind:'category',id:'10',title:'Sports',category:'Sports'},{kind:'channel',id:'1',title:'Sport One',category:'Sports'}];
    const ingest=async(rows: typeof first)=> (await db.query<{result:{posted:number,baseline:boolean}}>('select public.ingest_new_content_tv($1::jsonb) as result',[JSON.stringify(rows)])).rows[0]!.result;
    expect((await ingest(first)).posted).toBe(0);
    // A sufficiently sized baseline keeps the 20% provider-health guard realistic.
    const base=Array.from({length:10},(_,i)=>({kind:'channel',id:String(i+1),title:`Channel ${i+1}`,category:'Sports'}));
    await db.exec('UPDATE public.new_content_tv_state SET last_count=0,baseline_at=NULL');
    await ingest(base);
    const added=[...base,{kind:'category',id:'20',title:'News',category:'News'},{kind:'channel',id:'11',title:'News One',category:'News'}];
    expect((await ingest(added)).posted).toBe(2);
    expect((await ingest(added)).posted).toBe(0);
    await expect(ingest([added[0]!])).rejects.toThrow('Unhealthy catalogue');
    await db.exec("UPDATE new_content_posts SET created_at=now()-interval '7 days',updated_at=now() WHERE kind='category'");
    expect((await db.query<{n:number}>('select expire_new_content_tv() as n')).rows[0]!.n).toBe(1);
    expect((await db.query<{n:number}>('select count(*)::int as n from new_content_posts')).rows[0]!.n).toBe(1);
    expect((await ingest(added)).posted).toBe(0);
    expect((await db.query<{n:number}>('select count(*)::int as n from new_content_tv_seen')).rows[0]!.n).toBe(13);
  } finally {await db.close();}
},20000);
