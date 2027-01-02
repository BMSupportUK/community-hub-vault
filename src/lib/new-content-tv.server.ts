import { playlistWatchRead } from './playlist-source.server';
import { tvAdditionCatalog } from './new-content-tv';
import { cleanupContentPosts } from './talk-new-content.server';
async function database() {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  return supabaseAdmin;
}
export async function refreshTvContent() {
  const [streams, categories] = await Promise.all([playlistWatchRead('get_live_streams'), playlistWatchRead('get_live_categories')]);
  const rows = tvAdditionCatalog(streams, categories);
  const db = await database();
  const { data, error } = await db.rpc('ingest_new_content_tv', { _rows: rows });
  if (error) throw new Error('Cannot save TV additions; baseline preserved');
  return data;
}
export async function cleanupAllNewContent() {
  const db = await database();
  const { data, error } = await db.rpc('expire_new_content_tv');
  if (error) throw new Error('Cannot expire TV additions');
  await cleanupContentPosts();
  return { tvRemoved: data, cleaned: true };
}
