import type { SupabaseClient } from "@supabase/supabase-js";

export type TalkChannelUnreadInput = {
  channelId: string;
  userId: string;
  since: string | null;
};

/** Ordinary Talk messages only; automatic posters now live in New Content. */
export async function countUnreadTalkChannel(
  client: SupabaseClient,
  input: TalkChannelUnreadInput,
): Promise<{ count: number; error: boolean }> {
  let query = client
    .from("chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("channel_id", input.channelId)
    .neq("sender_id", input.userId);
  if (input.since) query = query.gt("created_at", input.since);

  const result = await query;
  if (result.error) return { count: 0, error: true };
  return { count: result.count ?? 0, error: false };
}

export function latestChannelActivityAt(...timestamps: Array<string | null | undefined>): string | null {
  let latest: string | null = null;
  let latestTime = Number.NEGATIVE_INFINITY;
  for (const value of timestamps) {
    if (!value) continue;
    const time = Date.parse(value);
    if (!Number.isFinite(time) || time <= latestTime) continue;
    latest = value;
    latestTime = time;
  }
  return latest;
}
