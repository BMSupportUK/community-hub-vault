import { expect, mock, test } from "bun:test";
import { formatSportsListingEvents } from "../src/lib/sports-listing-format";
mock.module("@tanstack/react-start", () => ({ createServerFn: () => {
  let validate: (d: unknown) => unknown;
  const builder = { middleware: () => builder, inputValidator: (v: typeof validate) => { validate = v; return builder; }, handler: (handler: unknown) => ({ validate, handler }) };
  return builder;
} }));
mock.module("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
const picture = { title: "Arsenal v Manchester United", date: "Sunday 20 December 2026", time: "16:30", path: "11111111-1111-1111-1111-111111111111/0.png" };
const raw = formatSportsListingEvents([{ title: picture.title, date: picture.date, time: picture.time, channels: ["Sky Sports Main Event"] }], { sourceZone: "gmt" });
let parsed: Record<string, unknown> = {};
let destination = "EPL | Premier League";
const updates: { table: string; values: Record<string, unknown> }[] = [];
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: (table: string) => {
  const query = { select: () => query, eq: () => query, maybeSingle: async () => ({ error: null, data: table === "sports_categories" ? { id: "cat" } : table === "sports_blogs" ? { id: "guide", category_id: "cat", title: destination, body: "", fixture_cards: [], subcategory: null } : { id: "queue", parsed_event: parsed, status: "pending" } }), update: (values: Record<string, unknown>) => { updates.push({ table, values }); return query; }, then: (resolve: (v: unknown) => void) => resolve({ error: null }) };
  return query;
} } }));
async function importPost() {
  const fn = (await import("../src/lib/discord-import.functions")).resolveQueueItem as unknown as { handler: (d: unknown) => Promise<unknown> };
  const roles = { select: () => roles, eq: async () => ({ data: [{ role: "staff" }], error: null }) };
  return fn.handler({ data: { id: "queue", guideId: "guide", action: "import", category: "Football", subcategory: null, title: "" }, context: { userId: "staff", supabase: { from: () => roles } } });
}
test("Premier League import saves picture references alongside authoritative text", async () => {
  updates.length = 0; destination = "EPL | Premier League";
  parsed = { raw, fixture_cards: [picture], fixture_attachments: [{}] };
  expect(await importPost()).toEqual({ ok: true, guideIds: ["guide"] });
  const guide = updates.find((u) => u.table === "sports_blogs")!;
  expect(guide.values.fixture_cards).toEqual([picture]);
  expect(String(guide.values.body)).toContain("Sky Sports Main Event");
  expect(String(guide.values.body)).toContain("Arsenal v Manchester United");
});
test("pictures cannot be imported into another sports guide", async () => {
  updates.length = 0; destination = "NFL Sunday Ticket";
  parsed = { raw, fixture_cards: [picture] };
  await expect(importPost()).rejects.toThrow("Fixture pictures can only go into the Premier League guide");
  expect(updates.length).toBe(0);
});
test("unread Premier League pictures remain pending instead of silently becoming text-only", async () => {
  updates.length = 0; destination = "EPL | Premier League";
  parsed = { raw, fixture_attachments: [{}] };
  await expect(importPost()).rejects.toThrow("Read the Premier League fixture pictures");
  expect(updates.length).toBe(0);
});
test("other sports text imports ignore attachments and keep the existing system", async () => {
  updates.length = 0; destination = "NFL Sunday Ticket";
  parsed = { raw, fixture_attachments: [{}] };
  expect(await importPost()).toEqual({ ok: true, guideIds: ["guide"] });
  expect(updates.find((u) => u.table === "sports_blogs")?.values.fixture_cards).toBeUndefined();
});
