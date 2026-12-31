import { catalogTitles, episodeRows, healthyCatalog, type ContentKind } from './talk-new-content';
import { playlistWatchRead } from './playlist-source.server';
type Db = { from: (table: string) => any; rpc: (name: string, args?: Record<string,unknown>) => PromiseLike<{ data: any; error: unknown }> };
async function database(): Promise<Db> { const { supabaseAdmin } = await import('@/integrations/supabase/client.server'); return supabaseAdmin as unknown as Db; }
export async function refreshContentCatalog(kind: ContentKind, db?: Db, read = playlistWatchRead) {
  db ??= await database();
  const { data: state, error: stateError } = await db.from('talk_content_catalog_state').select('baseline_at,last_count').eq('kind',kind).single();
  if (stateError || !state) throw new Error('Cannot read announcement baseline');
  const [raw,categories] = await Promise.all([read(kind === 'film' ? 'get_vod_streams' : 'get_series'),read(kind === 'film' ? 'get_vod_categories' : 'get_series_categories')]);
  const titles = catalogTitles(kind,raw,categories);
  if (!healthyCatalog(titles.length,state.last_count)) throw new Error('Catalogue changed unexpectedly; baseline preserved');
  const baseline = !state.baseline_at;
  const now = new Date().toISOString();
  let posted = 0;
  for (let offset=0;offset<titles.length;offset+=500) {
    const { data,error } = await db.rpc('talk_content_ingest',{ _kind:kind,_rows:titles.slice(offset,offset+500),_baseline:baseline });
    if (error) throw new Error('Cannot save announcement batch');
    posted += Number(data ?? 0);
    const stamp = await db.from("talk_content_seen").update({catalog_seen_at:now}).eq("kind",kind).in("content_id",titles.slice(offset,offset+500).map(row=>row.id));
    if(stamp.error)throw new Error("Cannot complete catalogue batch");
  }
  const { error } = await db.from('talk_content_catalog_state').update({ baseline_at:state.baseline_at ?? now,last_count:titles.length,checked_at:now }).eq('kind',kind);
  if (error) throw new Error('Cannot complete announcement baseline');
  return { kind, count:titles.length, posted, baseline };
}
export async function episodeCheckBatches(db?: Db, skip=false): Promise<Array<{ id: string; seriesIds: string[] }>> {
  if(skip)return [];
  db ??= await database();
  const {data:state,error:stateError}=await db.from("talk_content_catalog_state").select("checked_at").eq("kind","series").single();
  if(stateError||!state?.checked_at)return [];
  const [changed,rotating] = await Promise.all([
    db.from('talk_content_seen').select('content_id').eq('kind','series').eq('catalog_seen_at',state.checked_at).eq('episodes_pending',true).order('episodes_checked_at',{nullsFirst:true}).order('content_id').limit(300),
    db.from('talk_content_seen').select('content_id').eq('kind','series').eq('catalog_seen_at',state.checked_at).order('episodes_checked_at',{nullsFirst:true}).order('content_id').limit(100),
  ]);
  if (changed.error || rotating.error) throw new Error('Cannot read episode check queue');
  const ids = [...new Set<string>([...(changed.data ?? []),...(rotating.data ?? [])].map((r:{content_id:string})=>r.content_id))];
  return Array.from({length:Math.ceil(ids.length/10)},(_,i)=>({id:String(i),seriesIds:ids.slice(i*10,i*10+10)}));
}
export async function checkEpisodeBatch(ids: string[], db?: Db, read = playlistWatchRead) {
  if (ids.length>10) throw new Error('Episode batch too large');
  db ??= await database();
  let checked=0,posted=0,failed=0;
  for (const id of ids) {
    try {
      const episodes = episodeRows(await read('get_series_info',{series_id:id}));
      if (!episodes.length) throw new Error('Empty episode details');
      const {data,error} = await db.rpc('talk_content_episodes',{_id:id,_episodes:episodes});
      if (error) throw new Error('Cannot save episode announcement');
      checked++; posted+=Number(data ?? 0);
    } catch {
      failed++;
      const {error}=await db.from("talk_content_seen").update({episodes_checked_at:new Date().toISOString()}).eq("kind","series").eq("content_id",id);
      if(error)throw new Error("Cannot preserve episode check progress");
    }
  }
  return {checked,posted,failed};
}
export async function cleanupContentPosts(db?: Db) {
  db ??= await database();
  const {error} = await db.from('talk_content_announcements').delete().lte('expires_at',new Date().toISOString());
  if (error) throw new Error('Cannot remove expired automatic posters');
  return { cleaned:true };
}
