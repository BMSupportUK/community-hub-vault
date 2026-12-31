import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { playlistWatchRead } from './playlist-source.server';
import { contentDetails } from './talk-content-details';

export async function readTalkContentDetails(id: string, db: Pick<SupabaseClient<Database>, 'from'>, read=playlistWatchRead) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new Error('This poster is no longer available.');
  // Read as the caller: the poster policy enforces roles, channel access and seven-day expiry.
  const {data,error}=await db.from('talk_content_announcements').select('announcement_key').eq('id',id).gt('expires_at',new Date().toISOString()).maybeSingle();
  if(error||!data)throw new Error('This poster is no longer available.');
  const match=/^(film|series|episodes):(\d{1,20})(?::[a-f0-9]{32})?$/.exec(data.announcement_key);
  if(!match?.[2])throw new Error('This poster is no longer available.');
  try {
    return contentDetails(await read(match[1]==='film'?'get_vod_info':'get_series_info',match[1]==='film'?{vod_id:match[2]}:{series_id:match[2]}));
  } catch {throw new Error('Details could not be loaded. Please try again.');}
}