import { afterAll, beforeEach, expect, mock, setSystemTime, test } from "bun:test";
// Finished fixtures drop out of the guide, so these checks run on the match day.
afterAll(() => { setSystemTime(); });
import { formatSportsListingEvents, plainListingToHtml, parseSportsListingBlock } from "../src/lib/sports-listing-format";
const card = { title: "Arsenal vs Manchester United", date: "Sunday, 20 December 2026", time: "16:30", path: "64cd79c0-69ab-4293-8f4f-caa67c3e2c84/0.png" };
const raw = formatSportsListingEvents([{ ...card, channels: ["Sky Sports Main Event"] }], { sourceZone: "gmt" });
let status = "pending";
let guide: { id: string; title: string; body: string; fixture_cards: unknown; updated_at: string | null } | null;
let collide = false;
const writes: { table: string; values: Record<string, unknown> }[] = [];
const filters: { column: string; value: unknown }[] = [];
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: (table: string) => {
  let values: Record<string, unknown> | undefined;
  const query = {
    select: () => query,
    eq: (column: string, value: unknown) => { filters.push({ column, value }); return query; },
    is: (column: string, value: unknown) => { filters.push({ column, value }); return query; },
    maybeSingle: async () => ({ data: table === "sports_blogs" ? guide : { status }, error: null }),
    update: (v: Record<string, unknown>) => { values = v; return query; },
    then: (resolve: (v: unknown) => void) => {
      if (collide && table === "sports_blogs") { collide = false; return resolve({ data: [], error: null }); }
      if (values) {
        writes.push({ table, values });
        if (table === "sports_blogs" && guide) Object.assign(guide, values);
        if (table === "discord_import_queue" && values.status) status = String(values.status);
      }
      return resolve({ data: [{ id: "guide" }], error: null });
    },
  };
  return query;
} } }));
const { publishDirectFixturePost, directFixtureInput, directFixtureRunKey } = await import("../src/lib/premier-league-direct-import.server");
beforeEach(() => {
  setSystemTime(new Date("2026-12-20T12:00:00Z"));
  status = "pending"; collide = false; writes.length = 0; filters.length = 0;
  guide = { id: "guide", title: "English Premier League TV Channels", body: plainListingToHtml(formatSportsListingEvents([{ title: "Brighton v Everton", date: card.date, time: "14:00", channels: ["Fubo Sports"] }], { sourceZone: "gmt" })), fixture_cards: [], updated_at: null };
});
test("direct import targets only the exact TV Channels guide and preserves other fixtures", async () => {
  expect(await publishDirectFixturePost("post", raw, [card])).toEqual({ imported: 1 });
  expect(filters).toContainEqual({ column: "title", value: "English Premier League TV Channels" });
  expect(parseSportsListingBlock(guide!.body).map((e) => e.title)).toEqual(["Brighton v Everton", "Arsenal v Manchester United"]);
  expect(guide!.fixture_cards).toEqual([card]);
  expect(writes.some((w) => "published" in w.values)).toBe(false);
  expect(status).toBe("imported");
});
test("repeating an imported post does not write again", async () => {
  status = "imported";
  expect(await publishDirectFixturePost("post", raw, [card])).toEqual({ imported: 0 });
  expect(writes).toHaveLength(0);
});
test("recovery after a queue-status failure merges the same card without duplicates", async () => {
  await publishDirectFixturePost("post", raw, [card]);
  status = "pending";
  await publishDirectFixturePost("post", raw, [card]);
  expect(guide!.fixture_cards).toEqual([card]);
  expect(parseSportsListingBlock(guide!.body).filter((e) => e.title === "Arsenal v Manchester United")).toHaveLength(1);
});
test("a concurrent guide edit is re-read rather than overwritten", async () => {
  collide = true;
  expect(await publishDirectFixturePost("post", raw, [card])).toEqual({ imported: 1 });
  expect(filters.filter((f) => f.column === "updated_at")).toHaveLength(2);
});
test("a missing or ambiguous destination leaves the post pending", async () => {
  guide = null;
  await expect(publishDirectFixturePost("post", raw, [card])).rejects.toThrow("could not be found uniquely");
  expect(status).toBe("pending"); expect(writes).toHaveLength(0);
});
test("direct input accepts the confirmed date, never invents one, and rejects malformed dates", () => {
  const id = "64cd79c0-69ab-4293-8f4f-caa67c3e2c84";
  expect(directFixtureInput.parse({ id, date: "20/12/2026" }).date).toBe("20/12/2026");
  expect(directFixtureInput.parse({ id, date: "" }).date).toBe("");
  expect(() => directFixtureInput.parse({ id, date: "tomorrow" })).toThrow();
});
test("explicit staff resend starts a new attempt while duplicate delivery reuses the original key", () => {
  const input = { id: "64cd79c0-69ab-4293-8f4f-caa67c3e2c84", date: "20/12/2026" };
  expect(directFixtureRunKey(input)).toBe(directFixtureRunKey({ ...input }));
  const attempt = "11111111-1111-1111-1111-111111111111";
  expect(directFixtureRunKey({ ...input, attempt })).not.toBe(directFixtureRunKey(input));
  expect(directFixtureRunKey({ ...input, attempt })).toBe(directFixtureRunKey({ ...input, attempt }));
  expect(directFixtureRunKey({ ...input, attempt }).length).toBeLessThanOrEqual(64);
});