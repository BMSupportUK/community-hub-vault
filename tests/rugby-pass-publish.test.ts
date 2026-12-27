import { afterAll, beforeEach, expect, mock, setSystemTime, test } from "bun:test";
import { parseSportsListingBlock } from "../src/lib/sports-listing-format";
const raw = "VIP | Rugby Pass\nSunday, 27 December 2026\nRugby Pass 06: Munster v Leinster 19:45";
let post: { status: string; raw_text: string; created_at: string; parsed_event: Record<string, unknown> };
let guides: { id: string; title: string; body: string; updated_at: string | null }[];
let queueFails = false;
let collide = false;
const writes: { table: string; values: Record<string, unknown> }[] = [];
const filters: { column: string; value: unknown }[] = [];
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: (table: string) => {
  let values: Record<string, unknown> | undefined;
  const q = {
    select: () => q,
    eq: (column: string, value: unknown) => { filters.push({ column, value }); return q; },
    is: (column: string, value: unknown) => { filters.push({ column, value }); return q; },
    maybeSingle: async () => ({ data: post, error: null }),
    limit: async () => ({ data: guides, error: null }),
    update: (v: Record<string, unknown>) => { values = v; return q; },
    then: (resolve: (v: unknown) => void) => {
      if (table === "discord_import_queue" && queueFails) return resolve({ error: new Error("failed") });
      if (table === "sports_blogs" && collide) return resolve({ data: [], error: null });
      if (values) {
        writes.push({ table, values });
        if (table === "sports_blogs") Object.assign(guides[0]!, values);
        else Object.assign(post, values);
      }
      return resolve({ data: [{ id: "guide" }], error: null });
    },
  }; return q;
} } }));
const { publishRugbyPassPost } = await import("../src/lib/rugby-pass-import.server");
beforeEach(() => {
  setSystemTime(new Date("2026-12-27T10:22:00Z"));
  post = { status: "pending", raw_text: raw, created_at: "2026-12-27T10:11:21Z", parsed_event: {} };
  guides = [{ id: "guide", title: "Rugby Pass", body: "", updated_at: null }];
  queueFails = false; collide = false; writes.length = 0; filters.length = 0;
});
afterAll(() => setSystemTime());
test("direct bot publish updates only existing Rugby Pass and leaves cover, adverts and publication unchanged", async () => {
  expect(await publishRugbyPassPost("post")).toEqual({ imported: 1, needsReview: false });
  expect(filters).toContainEqual({ column: "title", value: "Rugby Pass" });
  expect(parseSportsListingBlock(guides[0]!.body)[0]).toMatchObject({ title: "Munster v Leinster", time: "19:45 GMT", channels: ["Rugby Pass 06"] });
  expect(Object.keys(writes.find((write) => write.table === "sports_blogs")!.values).sort()).toEqual(["body", "updated_at"]);
  expect(post.status).toBe("imported");
  expect(await publishRugbyPassPost("post")).toEqual({ imported: 0, needsReview: false });
});
test("undated post leaves guide unchanged and records the review reason", async () => {
  post.raw_text = raw.replace("Sunday, 27 December 2026\n", "");
  expect(await publishRugbyPassPost("post")).toEqual({ imported: 0, needsReview: true });
  expect(guides[0]!.body).toBe("");
  expect(post.status).toBe("pending");
  expect(post.parsed_event["auto_hold_reason"]).toContain("match date");
});
test("missing or duplicate guides and concurrent edits never overwrite a guide", async () => {
  guides = [];
  await expect(publishRugbyPassPost("post")).rejects.toThrow("uniquely");
  guides = [{ id: "guide", title: "Rugby Pass", body: "", updated_at: null }];
  guides.push({ ...guides[0]!, id: "duplicate" });
  await expect(publishRugbyPassPost("post")).rejects.toThrow("uniquely");
  guides.pop(); collide = true;
  await expect(publishRugbyPassPost("post")).rejects.toThrow("changed");
  expect(writes).toEqual([]); expect(post.status).toBe("pending");
});
test("failed queue write retries without duplicate matches", async () => {
  queueFails = true;
  await expect(publishRugbyPassPost("post")).rejects.toThrow("queue status");
  expect(post.status).toBe("pending"); queueFails = false;
  await publishRugbyPassPost("post");
  expect(parseSportsListingBlock(guides[0]!.body)).toHaveLength(1);
  expect(post.status).toBe("imported");
});