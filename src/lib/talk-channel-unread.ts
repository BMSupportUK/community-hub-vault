import type { SupabaseClient } from "@supabase/supabase-js";
import { isContentChannel } from "./talk-new-content";

export type TalkChannelUnreadInput = {
  channelId: string;
  slug: string;
  userId: string;
  since: string | null;
  now: string;
};

/** Ordinary Talk messages plus, for the two content rooms, their automatic posters. */
export async function countUnreadTalkChannel(
  client: SupabaseClient,
  input: TalkChannelUnreadInput,
): Promise<{ count: number; error: boolean }> {
  let messageQuery = client
    .from("chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("channel_id", input.channelId)
    .neq("sender_id", input.userId);
  if (input.since) messageQuery = messageQuery.gt("created_at", input.since);

  const posterRequest = isContentChannel(input.slug)
    ? (() => {
        let query = client
          .from("talk_content_announcements")
          .select("id", { count: "exact", head: true })
          .eq("channel_id", input.channelId)
          .gt("expires_at", input.now);
        if (input.since) query = query.gt("created_at", input.since);
        return query;
      })()
    : null;

  const [messageResult, posterResult] = await Promise.all([messageQuery, posterRequest]);
  if (messageResult.error || posterResult?.error) return { count: 0, error: true };
  return { count: (messageResult.count ?? 0) + (posterResult?.count ?? 0), error: false };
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

export function latestUnexpiredPostAt(
  posts: readonly { created_at: string; expires_at: string }[],
  now: number,
): string | null {
  return latestChannelActivityAt(
    ...posts.filter((post) => Date.parse(post.expires_at) > now).map((post) => post.created_at),
  );
}
