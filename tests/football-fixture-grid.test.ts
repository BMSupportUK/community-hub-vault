import { afterAll, beforeEach, expect, mock, test } from "bun:test";
const names = ["Notts County v Blackpool", "Wycombe Wanderers v Arsenal U21", "Barnet v Leicester City", "Luton Town v Crystal Palace U21"];
let fixtures = names.map((title, i) => ({ fixture_card: true, title, league: "EFL Trophy", date: "22/12/2026", time: "19:00", channels: [`EFL 0${i + 1}`], crop: { x: (i % 2) / 2, y: Math.floor(i / 2) / 2, width: 0.5, height: 0.5 } }));
const original = structuredClone(fixtures);
let uploaded = 0;
mock.module("@lovable.dev/ai-gateway", () => ({ streamResponse: async () => (async function* () { yield { type: "response.output_text.delta", delta: JSON.stringify({ fixtures }) }; yield { type: "response.completed" }; })() }));
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { storage: { from: () => ({ upload: async () => { uploaded++; return { error: null }; } }) } } }));
const saved = globalThis.fetch;
globalThis.fetch = (async () => new Response(new Uint8Array([1, 2]), { headers: { "content-type": "image/png" } })) as typeof fetch;
afterAll(() => { globalThis.fetch = saved; });
beforeEach(() => { uploaded = 0; fixtures = structuredClone(original); });
const { readQueuedFootballGridPictures } = await import("../src/lib/football-fixture-grid.server");
const read = () => readQueuedFootballGridPictures("11111111-1111-1111-1111-111111111111", { fixture_attachments: [{ url: "https://cdn.discordapp.com/attachments/1/2/grid.png", filename: "grid.png", size: 2 }] }, "");
test("Cymru TV cards preserve January 2027 dates, UK times, channels and picture paths", async () => {
  fixtures = [{ ...original[0]!, title: "Barry Town v Caernarfon", league: "Cymru TV", date: "01/01/2027", time: "14:30", channels: ["Cymru Football 1"], crop: { x: 0, y: 0, width: 1, height: 1 } }];
  const result = await read();
  expect(result.guideTitle).toBe("Cymru Football TV");
  expect(result.cards[0]).toMatchObject({ title: "Barry Town v Caernarfon", date: "Friday, 1 January 2027", time: "14:30", path: "11111111-1111-1111-1111-111111111111/0.png" });
  expect(result.raw).toContain("Cymru Football 1");
  expect(uploaded).toBe(1);
  fixtures[0]!.date = "";
  await expect(read()).rejects.toThrow("fixture date");
  expect(uploaded).toBe(1);
});
test("four-match Trophy grid retains all crops, times and individual EFL channels", async () => {
  const result = await read();
  expect(result.guideTitle).toBe("EFL Trophy Streams");
  expect(result.cards.map((c) => c.title)).toEqual(names);
  expect(result.cards.map((c) => c.crop)).toEqual(original.map((f) => f.crop));
  expect(result.cards.every((c) => c.time === "19:00")).toBe(true);
  expect(uploaded).toBe(1);
});
test("logo or unknown competition never writes a picture", async () => {
  fixtures[0]!.fixture_card = false;
  await expect(read()).rejects.toThrow("not a fixture card");
  expect(uploaded).toBe(0);
  fixtures = structuredClone(original); fixtures[0]!.league = "EFL Competitions";
  await expect(read()).rejects.toThrow("explicitly identify");
  expect(uploaded).toBe(0);
});
test("missing date or mixed competition stays pending without a saved grid", async () => {
  fixtures[0]!.date = "";
  await expect(read()).rejects.toThrow("fixture date");
  fixtures = structuredClone(original); fixtures[3]!.league = "League One";
  await expect(read()).rejects.toThrow("mixed leagues");
  expect(uploaded).toBe(0);
});

test("National League fixture picture retains date, time, crop and numbered channels", async () => {
  fixtures = [{ ...original[0]!, title: "Aldershot v Tamworth", league: "National League TV", date: "26/12/2026", time: "15:00", channels: ["National League 1"], crop: { x: 0, y: 0, width: 1, height: 1 } }];
  const result = await read();
  expect(result.guideTitle).toBe("National League TV");
  expect(result.cards[0]).toMatchObject({ title: "Aldershot v Tamworth", date: "Saturday, 26 December 2026", time: "15:00", crop: { x: 0, y: 0, width: 1, height: 1 } });
  expect(result.raw).toContain("National League 1");
  expect(uploaded).toBe(1);
});

test("a postponed National League card is retained without inventing a kick-off or blocking active fixtures", async () => {
  fixtures = [
    { ...original[0]!, title: "Forest Green Rovers v Barrow", league: "National League TV", date: "02/01/2027", time: "POSTPONED", postponed: true, channels: ["National League 7"], crop: { x: 0, y: 0, width: 1, height: 1 } },
    { ...original[0]!, title: "Wealdstone v Aldershot Town", league: "National League TV", date: "02/01/2027", time: "15:00", channels: ["National League 1"], crop: { x: 0, y: 0, width: 1, height: 1 } },
  ];
  const result = await read();
  expect(result.guideTitle).toBe("National League TV");
  expect(result.cards).toHaveLength(2);
  expect(result.cards[0]).toMatchObject({ title: "Forest Green Rovers v Barrow", date: "Saturday, 2 January 2027", time: "POSTPONED", postponed: true });
  expect(result.cards[1]).toMatchObject({ title: "Wealdstone v Aldershot Town", date: "Saturday, 2 January 2027", time: "15:00" });
  expect(result.raw).toContain("Wealdstone v Aldershot Town");
  expect(result.raw).not.toContain("Forest Green Rovers");
  expect(uploaded).toBe(1);
});

test("National League card without a date remains pending", async () => {
  fixtures = [{ ...original[0]!, league: "National League", date: "" }];
  await expect(read()).rejects.toThrow("fixture date");
  expect(uploaded).toBe(0);
});

test("card printing only day and month takes the year nearest to when it was sent", async () => {
  fixtures = [{ ...original[0]!, title: "Crystal Palace v Arsenal", league: "Premier League", date: "27/12", time: "19:00", channels: ["Sky Sports Main Event"], crop: { x: 0, y: 0, width: 1, height: 1 } }];
  const result = await readQueuedFootballGridPictures("11111111-1111-1111-1111-111111111111", { fixture_attachments: [{ url: "https://cdn.discordapp.com/attachments/1/2/grid.png", filename: "grid.png", size: 2 }] }, "", 0, "2026-12-27T07:50:38Z");
  expect(result.cards[0]).toMatchObject({ date: "Sunday, 27 December 2026", time: "19:00" });
});

test("day-and-month dates cross the new year and reject impossible days", async () => {
  const { resolveFixtureDate } = await import("../src/lib/football-fixture-date");
  expect(resolveFixtureDate("01/01", new Date("2026-12-30T10:00:00Z"))).toBe("01/01/2027");
  expect(resolveFixtureDate("30/12", new Date("2027-01-01T10:00:00Z"))).toBe("30/12/2026");
  expect(resolveFixtureDate("22/12/2026", new Date("2027-06-01T00:00:00Z"))).toBe("22/12/2026");
  expect(resolveFixtureDate("31/02", new Date("2026-12-27T00:00:00Z"))).toBeNull();
  expect(resolveFixtureDate("", new Date("2026-12-27T00:00:00Z"))).toBeNull();
  expect(resolveFixtureDate(null, new Date("2026-12-27T00:00:00Z"))).toBeNull();
});
test("Rugby Pass pictures keep their numbered feeds, date and exact picture reference", async () => {
  fixtures = [{ ...original[0]!, title: "Munster v Leinster", league: "Rugby Pass", date: "27/12", time: "19:45", channels: ["Rugby Pass 06"], crop: { x: 0, y: 0, width: 1, height: 1 } }];
  const result = await readQueuedFootballGridPictures("11111111-1111-1111-1111-111111111111", { fixture_attachments: [{ url: "https://cdn.discordapp.com/attachments/1/2/grid.png", filename: "grid.png", size: 2 }] }, "", 0, "2026-12-27T10:34:00Z", true);
  expect(result.guideTitle).toBe("Rugby Pass");
  expect(result.cards[0]).toMatchObject({ title: "Munster v Leinster", date: "Sunday, 27 December 2026", time: "19:45", path: "11111111-1111-1111-1111-111111111111/0.png" });
  expect(result.raw).toContain("Rugby Pass 06");
  expect(uploaded).toBe(1);
});

test("NFL Sunday picture retains supplied UK date, time and numbered channels", async () => {
  fixtures = [{ ...original[0]!, title: "Cowboys at Rams", league: "NFL Sunday Ticket", date: "27/12", time: "21:05", channels: ["NFL 14"], crop: { x: 0, y: 0, width: 1, height: 1 } }];
  const input = { fixture_attachments: [{ url: "https://cdn.discordapp.com/attachments/1/2/grid.png", filename: "grid.png", size: 2 }] };
  const result = await readQueuedFootballGridPictures("11111111-1111-1111-1111-111111111111", input, "", 0, "2026-12-27T10:34:00Z", true, true);
  expect(result.guideTitle).toBe("NFL Games Pass");
  expect(result.cards[0]).toMatchObject({ title: "Cowboys at Rams", date: "Sunday, 27 December 2026", time: "21:05", path: "11111111-1111-1111-1111-111111111111/0.png" });
  expect(result.raw).toContain("NFL 14");
  expect(uploaded).toBe(1);
  fixtures[0]!.date = "";
  await expect(readQueuedFootballGridPictures("11111111-1111-1111-1111-111111111111", input, "", 0, "2026-12-27T10:34:00Z", true, true)).rejects.toThrow("fixture date");
  expect(uploaded).toBe(1);
});


test("NBA picture keeps UK next-day start, numbered feed and private picture; missing dates are rejected", async () => {
  fixtures = [{ ...original[0]!, title: "Timberwolves @ Pacers", league: "NBA League Pass", date: "28/12/2026", time: "00:30", channels: ["NBA 03"], crop: { x: 0, y: 0, width: 1, height: 1 } }];
  const input = { fixture_attachments: [{ url: "https://cdn.discordapp.com/attachments/1/2/grid.png", filename: "grid.png", size: 2 }] };
  const readNba = () => readQueuedFootballGridPictures("11111111-1111-1111-1111-111111111111", input, "", 0, "2026-12-27T14:07:00Z", true, true, true);
  const result = await readNba();
  expect(result.guideTitle).toBe("NBA League Pass");
  expect(result.cards[0]).toMatchObject({ title: "Timberwolves @ Pacers", date: "Monday, 28 December 2026", time: "00:30", path: "11111111-1111-1111-1111-111111111111/0.png" });
  expect(result.raw).toContain("NBA 03");
  expect(uploaded).toBe(1);
  fixtures[0]!.date = "";
  await expect(readNba()).rejects.toThrow("fixture date");
  expect(uploaded).toBe(1);
  fixtures[0]!.date = "28/12/2026";
  fixtures[0]!.league = "WNBA League Pass";
  await expect(readNba()).rejects.toThrow("explicitly identify");
  expect(uploaded).toBe(1);
});


test("Center Ice picture keeps converted UK date and time with its numbered NHL feed", async () => {
  fixtures = [{ ...original[0]!, title: "Lightning at Golden Knights", league: "NHL Center Ice", date: "27/12/2026", time: "22:30", channels: ["NHL 11"], crop: { x: 0, y: 0, width: 1, height: 1 } }];
  const input = { fixture_attachments: [{ url: "https://cdn.discordapp.com/attachments/1/2/grid.png", filename: "grid.png", size: 2 }] };
  const readCenterIce = () => readQueuedFootballGridPictures("11111111-1111-1111-1111-111111111111", input, "", 0, "2026-12-27T14:20:00Z", true, true, true, true);
  const result = await readCenterIce();
  expect(result.guideTitle).toBe("NHL Center Ice");
  expect(result.cards[0]).toMatchObject({ title: "Lightning at Golden Knights", date: "Monday, 28 December 2026", time: "03:30 GMT", path: "11111111-1111-1111-1111-111111111111/0.png" });
  expect(result.raw).toContain("03:30 GMT");
  expect(result.raw).toContain("NHL 11");
  expect(uploaded).toBe(1);
  fixtures[0]!.date = "";
  await expect(readCenterIce()).rejects.toThrow("fixture date");
  expect(uploaded).toBe(1);
  fixtures[0]!.date = "27/12/2026";
  fixtures[0]!.league = "NHL Set 2";
  await expect(readCenterIce()).rejects.toThrow("explicitly identify");
  expect(uploaded).toBe(1);
});

test("Scottish Premier League card retains its picture, January date, UK time and broadcaster", async () => {
  fixtures = [{ ...original[0]!, title: "Celtic v Rangers", league: "Scottish Premier League", date: "02/01/2027", time: "12:30", channels: ["Sky Sports Football"], crop: { x: 0, y: 0, width: 1, height: 1 } }];
  const result = await read();
  expect(result.guideTitle).toBe("Scotland Premier League Streams");
  expect(result.cards[0]).toMatchObject({ title: "Celtic v Rangers", date: "Saturday, 2 January 2027", time: "12:30", path: "11111111-1111-1111-1111-111111111111/0.png" });
  expect(result.raw).toContain("Sky Sports Football");
  expect(result.raw).not.toContain("Under Team Channels");
  expect(uploaded).toBe(1);
  fixtures[0]!.date = "";
  await expect(read()).rejects.toThrow("fixture date");
  expect(uploaded).toBe(1);
});
