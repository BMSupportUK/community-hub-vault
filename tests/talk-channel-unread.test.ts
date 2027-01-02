import { expect, test } from "bun:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { countUnreadTalkChannel, latestChannelActivityAt } from "../src/lib/talk-channel-unread";

type Reply = { count: number | null; error: { message: string } | null };
type Call = { table: string; method: string; column: string; value: unknown };

function fakeClient(results: Record<string, Reply>, calls: Call[]): SupabaseClient {
  return {
    from(table: string) {
      const query = {
        select(_column: string, _options?: unknown) { return query; },
        eq(column: string, value: unknown) { calls.push({ table, method: "eq", column, value }); return query; },
        neq(column: string, value: unknown) { calls.push({ table, method: "neq", column, value }); return query; },
        gt(column: string, value: unknown) { calls.push({ table, method: "gt", column, value }); return query; },
        then(resolve: (value: Reply) => unknown, reject: (reason: unknown) => unknown) {
          return Promise.resolve(results[table] ?? { count: null, error: { message: "Unexpected table" } }).then(resolve, reject);
        },
      };
      return query;
    },
  } as unknown as SupabaseClient;
}

const input = {
  channelId: "channel-1",
  userId: "viewer-1",
  since: "2027-01-01T00:00:00.000Z",
};

test("Talk unread counts use only chat messages after automatic posters move to New Content", async () => {
  const calls: Call[] = [];
  const client = fakeClient({
    chat_messages: { count: 2, error: null },
    talk_content_announcements: { count: 13, error: null },
  }, calls);
  await expect(countUnreadTalkChannel(client, input)).resolves.toEqual({ count: 2, error: false });
  expect(calls).toContainEqual({ table: "chat_messages", method: "gt", column: "created_at", value: input.since });
  expect(calls.some((call) => call.table === "talk_content_announcements")).toBe(false);
});

test("ordinary Talk channels keep their existing message-only count", async () => {
  const calls: Call[] = [];
  const client = fakeClient({ chat_messages: { count: 4, error: null } }, calls);
  await expect(countUnreadTalkChannel(client, { ...input, since: null })).resolves.toEqual({ count: 4, error: false });
  expect(calls.some((call) => call.table === "talk_content_announcements")).toBe(false);
});

test("a message read failure is not reported as a successful zero count", async () => {
  const client = fakeClient({
    chat_messages: { count: null, error: { message: "Unavailable" } },
  }, []);
  await expect(countUnreadTalkChannel(client, input)).resolves.toEqual({ count: 0, error: true });
});

test("latest activity still chooses the newest chat timestamp", () => {
  const posterAt = "2027-01-01T14:00:25.824Z";
  expect(latestChannelActivityAt(null, posterAt)).toBe(posterAt);
  expect(latestChannelActivityAt("2027-01-01T13:00:00.000Z", posterAt)).toBe(posterAt);
  expect(latestChannelActivityAt(null, null)).toBeNull();
});
