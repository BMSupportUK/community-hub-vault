import { beforeEach, afterAll, expect, mock, setSystemTime, test } from "bun:test";
import { fixtureGuideTitles } from "../src/lib/football-fixture-target";
import { formatSportsListingEvents, parseSportsListingBlock, plainListingToHtml } from "../src/lib/sports-listing-format";
let status = "pending";
let missing = "";
let queueFails = false;
const targets: string[] = [];
const guides = new Map<string, { id: string; title: string; body: string; fixture_cards: unknown; updated_at: null }>();
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: (table: string) => {
  let target = ""; let wanted: string[] = []; let values: Record<string, unknown> | undefined;
  const q = {
    select: () => q,
    eq: (column: string, value: string) => { if (column === "title") { target = value; targets.push(value); } if (column === "id" && table === "sports_blogs") target = value; return q; },
    is: () => q,
    in: (_column: string, names: string[]) => { wanted = names; targets.push(names[0]!); return q; },
    limit: async () => ({ data: wanted.filter((n) => n !== missing && guides.has(n)).map((n) => guides.get(n)!), error: null }),
    maybeSingle: async () => ({ data: table === "sports_blogs" ? target === missing ? null : guides.get(target) : { status }, error: null }),
    update: (v: Record<string, unknown>) => { values = v; return q; },
    then: (resolve: (v: unknown) => void) => {
      if (table === "discord_import_queue" && queueFails) return resolve({ error: new Error("failed") });
      if (values && table === "sports_blogs") Object.assign(guides.get(target)!, values);
      if (values && table === "discord_import_queue") status = String(values.status);
      resolve({ data: [{ id: target }], error: null });
    },
  }; return q;
} } }));
const { publishFootballFixtures } = await import("../src/lib/football-fixture-publish.server");
beforeEach(() => {
  setSystemTime(new Date("2026-12-22T10:00:00Z")); status = "pending"; missing = ""; queueFails = false; targets.length = 0; guides.clear();
  for (const title of fixtureGuideTitles) guides.set(title, { id: title, title, body: "", fixture_cards: [], updated_at: null });
});
afterAll(() => setSystemTime());
function result(guideTitle: typeof fixtureGuideTitles[number], index = 0) {
  const card = { title: "Mansfield Town v Leyton Orient", date: "Tuesday, 22 December 2026", time: "19:45", path: `11111111-1111-1111-1111-111111111111/${index}.png` };
  return { guideTitle, cards: [card], raw: formatSportsListingEvents([{ ...card, channels: ["Mansfield Town", "Leyton Orient"] }], { sourceZone: "gmt", guideTitle }) };
}
for (const title of fixtureGuideTitles.slice(1)) test(`bot card goes only to ${title} with EPG details`, async () => {
  expect(await publishFootballFixtures("post", [result(title)])).toEqual({ imported: 1 });
  expect(targets).toEqual([title]); expect(status).toBe("imported");
  const events = parseSportsListingBlock(guides.get(title)!.body);
  expect(events[0]?.title).toBe("Mansfield Town v Leyton Orient");
  expect(events[0]?.time).toBe("19:45 GMT");
  expect(events[0]?.channels).toEqual(["Mansfield Town", "Leyton Orient"]);
  for (const other of fixtureGuideTitles.filter((t) => t !== title)) expect(guides.get(other)!.fixture_cards).toEqual([]);
});
test("mixed leagues are separated before the queue item is marked imported", async () => {
  expect(await publishFootballFixtures("post", [result(fixtureGuideTitles[1]), result(fixtureGuideTitles[2], 1), result(fixtureGuideTitles[3], 2)])).toEqual({ imported: 3 });
  expect(targets).toEqual(fixtureGuideTitles.slice(1, 4)); expect(status).toBe("imported");
});
test("Cymru card publishes to its existing guide with January 2027 details and no duplicate", async () => {
  setSystemTime(new Date("2027-01-01T13:06:00Z"));
  const { findEarliestEventUtcMs } = await import("../src/lib/parse-event-times");
  const guideTitle = "Cymru Football TV";
  const card = { title: "Barry Town v Caernarfon", date: "Friday, 1 January 2027", time: "14:30", path: "11111111-1111-1111-1111-111111111111/0.png" };
  const raw = formatSportsListingEvents([{ ...card, channels: ["Cymru Football 1"] }], { sourceZone: "gmt", guideTitle });
  const input = [{ guideTitle, cards: [card], raw }] as const;
  const results = input.map((r) => ({ ...r, cards: [...r.cards] }));
  expect(await publishFootballFixtures("post", results)).toEqual({ imported: 1 });
  expect(targets).toEqual([guideTitle]);
  expect(parseSportsListingBlock(guides.get(guideTitle)!.body)[0]).toMatchObject({ title: card.title, time: "14:30 GMT", channels: ["Cymru Football 1"] });
  expect(findEarliestEventUtcMs(guides.get(guideTitle)!.body)).toBe(Date.parse("2027-01-01T14:30:00Z"));
  expect(guides.get(guideTitle)!.fixture_cards).toEqual([card]);
  expect(await publishFootballFixtures("post", results)).toEqual({ imported: 0 });
});
test("missing destination leaves the post pending and repeated partial saves do not duplicate", async () => {
  missing = fixtureGuideTitles[2];
  const results = [result(fixtureGuideTitles[1]), result(fixtureGuideTitles[2], 1)];
  await expect(publishFootballFixtures("post", results)).rejects.toThrow("could not be found uniquely");
  expect(status).toBe("pending"); missing = "";
  expect(await publishFootballFixtures("post", results)).toEqual({ imported: 2 });
  expect(guides.get(fixtureGuideTitles[1])!.fixture_cards).toHaveLength(1);
});
test("failed queue completion can be retried without duplicating cards", async () => {
  queueFails = true; const results = [result(fixtureGuideTitles[2])];
  await expect(publishFootballFixtures("post", results)).rejects.toThrow("queue status");
  expect(status).toBe("pending"); queueFails = false;
  await publishFootballFixtures("post", results);
  expect(guides.get(fixtureGuideTitles[2])!.fixture_cards).toHaveLength(1);
  expect(await publishFootballFixtures("post", results)).toEqual({ imported: 0 });
});

test("EFL Trophy grid saves all four fixtures with their own numbered channels", async () => {
  const title = "EFL Trophy Streams";
  const names = ["Notts County v Blackpool", "Wycombe Wanderers v Arsenal U21", "Barnet v Leicester City", "Luton Town v Crystal Palace U21"];
  const cards = names.map((name) => ({ title: name, date: "Tuesday, 22 December 2026", time: "19:00", path: "11111111-1111-1111-1111-111111111111/0.png" }));
  const raw = formatSportsListingEvents(cards.map((card, i) => ({ ...card, channels: [`EFL 0${i + 1}`] })), { sourceZone: "gmt", guideTitle: title });
  expect(await publishFootballFixtures("post", [{ guideTitle: title, raw, cards }])).toEqual({ imported: 4 });
  const events = parseSportsListingBlock(guides.get(title)!.body);
  expect(events.map((e) => e.title)).toEqual(names);
  expect(events.map((e) => e.channels)).toEqual([["EFL 01"], ["EFL 02"], ["EFL 03"], ["EFL 04"]]);
  expect(events.every((e) => e.time === "19:00 GMT")).toBe(true);
  expect(targets).toEqual([title]);
});

test("National League card publishes only to its guide with numbered channel and no duplicate on retry", async () => {
  const guideTitle = "National League TV";
  const card = { title: "Aldershot v Tamworth", date: "Tuesday, 22 December 2026", time: "15:00", path: "11111111-1111-1111-1111-111111111111/0.png" };
  const raw = formatSportsListingEvents([{ ...card, channels: ["National League 1"] }], { sourceZone: "gmt", guideTitle });
  const input = [{ guideTitle, cards: [card], raw }] as const;
  const results = input.map((r) => ({ ...r, cards: [...r.cards] }));
  expect(await publishFootballFixtures("post", results)).toEqual({ imported: 1 });
  expect(targets).toEqual([guideTitle]);
  expect(parseSportsListingBlock(guides.get(guideTitle)!.body)[0]).toMatchObject({ title: card.title, time: "15:00 GMT", channels: ["National League 1"] });
  expect(status).toBe("imported");
  expect(await publishFootballFixtures("post", results)).toEqual({ imported: 0 });
  expect(guides.get(guideTitle)!.fixture_cards).toHaveLength(1);
});

test("renamed English Premier League guide still receives bot cards, and two candidates stop the import", async () => {
  const old = fixtureGuideTitles[0]; const renamed = "English Premier League";
  guides.delete(old); guides.set(renamed, { id: renamed, title: renamed, body: "", fixture_cards: [], updated_at: null });
  expect(await publishFootballFixtures("post", [result(old)])).toEqual({ imported: 1 });
  expect(guides.get(renamed)!.fixture_cards).toHaveLength(1); expect(status).toBe("imported");
  status = "pending"; guides.set(old, { id: old, title: old, body: "", fixture_cards: [], updated_at: null });
  await expect(publishFootballFixtures("post", [result(old, 1)])).rejects.toThrow("could not be found uniquely");
  expect(guides.get(old)!.fixture_cards).toEqual([]); expect(status).toBe("pending");
});

test("NFL Sunday picture saves to the existing Games Pass guide with exact numbered feeds", async () => {
  const guideTitle = "NFL Games Pass";
  const card = { title: "Cowboys at Rams", date: "Sunday, 27 December 2026", time: "21:05", path: "11111111-1111-1111-1111-111111111111/0.png" };
  const raw = formatSportsListingEvents([{ ...card, channels: ["NFL 14"] }], { sourceZone: "gmt", guideTitle });
  expect(await publishFootballFixtures("post", [{ guideTitle, cards: [card], raw }])).toEqual({ imported: 1 });
  expect(targets).toEqual([guideTitle]);
  expect(parseSportsListingBlock(guides.get(guideTitle)!.body)[0]).toMatchObject({ title: card.title, time: "21:05 GMT", channels: ["NFL 14"] });
  expect(guides.get(guideTitle)!.fixture_cards).toEqual([card]);
  expect(await publishFootballFixtures("post", [{ guideTitle, cards: [card], raw }])).toEqual({ imported: 0 });
});

test("NFL New Year card survives cleanup and replaces the previous guide summary", async () => {
  setSystemTime(new Date("2026-12-31T16:00:00Z"));
  const { pruneStaleSportsListingHtml } = await import("../src/lib/sports-listing-format");
  const { pruneExpiredGuideEvents } = await import("../src/lib/prune-expired-guide-events");
  const guideTitle = "NFL Games Pass";
  const card = { title: "Ravens at Bengals", date: "Friday, 1 January 2027", time: "01:15", path: "11111111-1111-1111-1111-111111111111/0.png" };
  const guide = guides.get(guideTitle)!;
  Object.assign(guide, { excerpt: "Thursday, 24th December · 18:00 GMT" });
  const raw = formatSportsListingEvents([{ ...card, channels: ["NFL 01"] }], { sourceZone: "gmt", guideTitle });
  expect(await publishFootballFixtures("post", [{ guideTitle, cards: [card], raw }])).toEqual({ imported: 1 });
  expect(guide).toMatchObject({ excerpt: "Friday, 1st January · 01:15 GMT" });
  expect(pruneStaleSportsListingHtml(guide.body, Date.now())).toBeNull();
  expect(pruneExpiredGuideEvents(guide.body, Date.now())).toBe(guide.body);
  expect(parseSportsListingBlock(guide.body)[0]).toMatchObject({ title: card.title, time: "01:15 GMT", channels: ["NFL 01"] });
});

test("EPL January first listing keeps its picture and channels through both cleanup paths", async () => {
  setSystemTime(new Date("2026-12-31T16:09:00Z"));
  const { pruneStaleSportsListingHtml } = await import("../src/lib/sports-listing-format");
  const { pruneExpiredGuideEvents } = await import("../src/lib/prune-expired-guide-events");
  const { findEarliestEventUtcMs } = await import("../src/lib/parse-event-times");
  const { matchingFixturePicture, liveFixtureCards } = await import("../src/lib/premier-league-fixture-cards");
  const guideTitle = fixtureGuideTitles[0];
  const renamed = "English Premier League";
  guides.delete(guideTitle);
  const guide = { id: renamed, title: renamed, body: "", fixture_cards: [] as unknown, updated_at: null };
  guides.set(renamed, guide);
  const card = { title: "Leeds United vs Everton", date: "Friday, 1 January 2027", time: "20:00", path: "86eaad81-b5c5-4f9d-a21a-b862c71ec178/0.png" };
  const raw = "Friday, 1 January 2027\n\n20:00 GMT\nLeeds United vs Everton\nLeeds United EPL SD | Everton EPL SD";
  expect(await publishFootballFixtures("post", [{ guideTitle, cards: [card], raw }])).toEqual({ imported: 1 });
  const event = parseSportsListingBlock(guide.body)[0]!;
  expect(event).toMatchObject({ title: "Leeds United v Everton", time: "20:00 GMT", channels: ["Leeds United EPL SD", "Everton EPL SD"] });
  const utc = findEarliestEventUtcMs(`${event.date}\n${event.time}`);
  expect(utc).toBe(Date.parse("2027-01-01T20:00:00Z"));
  expect(matchingFixturePicture(event.title, utc!, [{ ...card, url: "https://example.test/fixture.png" }])?.path).toBe(card.path);
  expect(pruneStaleSportsListingHtml(guide.body, Date.now())).toBeNull();
  expect(pruneExpiredGuideEvents(guide.body, Date.now())).toBe(guide.body);
  expect(liveFixtureCards(guide.fixture_cards, Date.now(), 10)).toEqual([card]);
});


test("NBA pictures publish only to League Pass with UK times and do not duplicate", async () => {
  const guideTitle = "NBA League Pass";
  const card = { title: "Timberwolves @ Pacers", date: "Monday, 28 December 2026", time: "00:30", path: "11111111-1111-1111-1111-111111111111/0.png" };
  const raw = formatSportsListingEvents([{ ...card, channels: ["NBA 03"] }], { sourceZone: "gmt", guideTitle });
  expect(await publishFootballFixtures("post", [{ guideTitle, cards: [card], raw }])).toEqual({ imported: 1 });
  expect(targets).toEqual([guideTitle]);
  expect(parseSportsListingBlock(guides.get(guideTitle)!.body)[0]).toMatchObject({ title: card.title, time: "00:30 GMT", channels: ["NBA 03"] });
  expect(guides.get(guideTitle)!.fixture_cards).toEqual([card]);
  expect(await publishFootballFixtures("post", [{ guideTitle, cards: [card], raw }])).toEqual({ imported: 0 });
});


test("Center Ice publication keeps the converted UK time without converting it twice", async () => {
  const guideTitle = "NHL Center Ice";
  const card = { title: "Lightning at Golden Knights", date: "Monday, 28 December 2026", time: "03:30 GMT", path: "11111111-1111-1111-1111-111111111111/0.png" };
  const raw = formatSportsListingEvents([{ ...card, channels: ["NHL 11"] }], { sourceZone: "gmt", guideTitle });
  expect(await publishFootballFixtures("post", [{ guideTitle, cards: [card], raw }])).toEqual({ imported: 1 });
  expect(targets).toEqual([guideTitle]);
  expect(parseSportsListingBlock(guides.get(guideTitle)!.body)[0]).toMatchObject({ title: card.title, time: "03:30 GMT", channels: ["NHL 11"] });
  expect(guides.get(guideTitle)!.fixture_cards).toEqual([card]);
});

test("Scottish Premier League card publishes to Streams, retaining details without duplicates", async () => {
  setSystemTime(new Date("2027-01-01T19:38:00Z"));
  const guideTitle = "Scotland Premier League Streams";
  const channelsTitle = "Scotland Premier League Channels";
  guides.set(channelsTitle, { id: channelsTitle, title: channelsTitle, body: "", fixture_cards: [], updated_at: null });
  const card = { title: "Celtic v Rangers", date: "Saturday, 2 January 2027", time: "12:30", path: "11111111-1111-1111-1111-111111111111/0.png" };
  const raw = formatSportsListingEvents([{ ...card, channels: ["Sky Sports Football"] }], { sourceZone: "gmt", guideTitle });
  const input = [{ guideTitle, raw, cards: [card] }] as const;
  const results = input.map((r) => ({ ...r, cards: [...r.cards] }));
  expect(await publishFootballFixtures("post", results)).toEqual({ imported: 1 });
  expect(targets).toEqual([guideTitle]);
  expect(parseSportsListingBlock(guides.get(guideTitle)!.body)[0]).toMatchObject({ title: card.title, time: "12:30 GMT", channels: ["Sky Sports Football"] });
  expect(guides.get(guideTitle)!.fixture_cards).toEqual([card]);
  expect(guides.get(channelsTitle)!.fixture_cards).toEqual([]);
  expect(await publishFootballFixtures("post", results)).toEqual({ imported: 0 });
});

test("postponed-only import preserves active listings and saves a visible picture with no invented time", async () => {
  const guideTitle = "National League TV";
  const initial = result(guideTitle);
  const guide = guides.get(guideTitle)!;
  guide.body = plainListingToHtml(initial.raw);
  const originalBody = guide.body;
  guide.fixture_cards = initial.cards;
  const card = { ...initial.cards[0]!, title: "Forest Green Rovers vs Barrow", date: "Saturday, 2 January 2027", time: "POSTPONED", postponed: true, path: "11111111-1111-1111-1111-111111111111/1.png" };
  expect(await publishFootballFixtures("post", [{ guideTitle, raw: "", cards: [card] }])).toEqual({ imported: 1 });
  expect(parseSportsListingBlock(guide.body).map((event) => event.title)).toEqual([initial.cards[0]!.title]);
  expect(guide.body).toBe(originalBody);
  expect(guide.fixture_cards).toEqual([...initial.cards, card]);
});
