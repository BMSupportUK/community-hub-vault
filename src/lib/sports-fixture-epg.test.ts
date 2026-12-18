// @ts-nocheck — bun:test is only used by the test runner.
import { expect, test } from 'bun:test';
import { sportsFixtureEpg } from './sports-fixture-epg';
import { countryEpgEnabled } from './provider-epg-policy';
const now = Date.parse('2026-11-08T13:33:00Z');
test('Scottish club channel lists the entered fixture, not iFollow/SPFL/EPL placeholders', () => {
  const r = sportsFixtureEpg('SC | Hearts', [{title:'Hearts v Falkirk',start:Date.parse('2026-11-08T15:00:00Z'),end:Date.parse('2026-11-08T17:00:00Z'),channels:['SC | Hearts','SC | Falkirk']}], now);
  expect(r.source).toBe('sports');
  expect(r.epg_listings?.map(p => atob(p.title))).toContain('Hearts v Falkirk');
  expect(r.epg_listings?.find(p => atob(p.title) === 'Hearts v Falkirk')?.start_timestamp).toBe(Date.parse('2026-11-08T15:00:00Z') / 1000);
});
test('ordinary channels keep provider EPG and country downloads stay disabled', () => {
  expect(sportsFixtureEpg('BBC One', [], now)).toEqual({epg_listings:null,source:'none'});
  expect(countryEpgEnabled()).toBe(false);
});
test('main Center Ice 01 gets the website fixture already linked to NHL Set 2 feed 01', () => {
  const start = Date.parse('2026-11-08T18:00:00Z');
  const events = [{title:'Panthers @ Bruins',start,end:start+9000000,competition:'NHL Center Ice',channels:['NHL 01 | Set 2 (Events Only)']}];
  const main = sportsFixtureEpg('NHL Center Ice 01 | (Events Only)',events,now);
  expect(main.source).toBe('sports');
  expect(main.epg_listings?.find(p => atob(p.title) === 'Panthers @ Bruins')?.start_timestamp).toBe(start/1000);
  expect(sportsFixtureEpg('NHL Center Ice 02 | (Events Only)',events,now).epg_listings?.map(p => atob(p.title))).toEqual(['No Event Scheduled']);
  expect(sportsFixtureEpg('NHL Network.',events,now).source).toBe('none');
  expect(events[0].channels).toEqual(['NHL 01 | Set 2 (Events Only)']);
});
test('Center Ice identity ignores changing programme text after the stable feed label', () => {
  const events = [{title:'Panthers @ Bruins',start:Date.parse('2026-11-08T18:00:00Z'),channels:['NHL Center Ice 01 | (Events Only)']}];
  expect(sportsFixtureEpg('NHL 01 | Set 2 (Events Only) | Old replay title',events,now).source).toBe('sports');
  expect(sportsFixtureEpg('NBA 01 | (Events Only)',events,now).epg_listings.map((l:any)=>Buffer.from(l.title,'base64').toString())).toEqual(['No Event Scheduled']);
});
import { sportsFixtureEpg as epg2 } from "./sports-fixture-epg";
test("NFL Sunday Ticket channel with no game gets a No Event Scheduled row, not a blank guide", () => {
  const r: any = epg2("NFL Sunday Ticket 01 |", [], Date.UTC(2026, 10, 22, 12));
  expect(r.source).toBe("sports");
  expect(r.epg_listings.length).toBe(1);
});
test("gap before a later game names that game and its UK start time", () => {
  const now = Date.UTC(2026, 10, 22, 12);
  const r: any = epg2("NFL Sunday Ticket 06 |", [{ title: "Cardinals @ Chiefs", start: Date.UTC(2026, 10, 22, 18), channels: ["NFL Sunday Ticket 06 |"] }], now);
  const first = r.epg_listings[0];
  expect(Buffer.from(first.description, "base64").toString()).toBe("Next: Cardinals @ Chiefs at 18:00");
});

test("every sports pass with no game today shows No Event Scheduled, ordinary channels keep provider guide", () => {
  for (const c of ["Rugby Pass 03", "Coupang Play 16 |", "Peacock 4 | (Events Only)", "ᴰᴬᶻᴺ ¹ 12 (CA | Main)", "NBA League Pass 05 |"]) expect((epg2(c, [], now) as any).source).toBe("sports");
  expect((epg2("Sky Sports Mix | FHD |", [], now) as any).source).toBe("none");
});

test("Today's Live Events feed takes its event from the Sports Guide \"Channel NN\" slot", () => {
  const now = Date.UTC(2026, 10, 29, 0, 0);
  const start = Date.UTC(2026, 10, 29, 1, 0);
  const r = sportsFixtureEpg("02 | Live Golf 01:00", [
    { title: "Live Golf", start, channels: ["Channel 02"] },
    { title: "MMA Mexico 10", start, channels: ["Channel 26"] },
  ], now);
  expect(r.source).toBe("sports");
  const real = (r.epg_listings ?? []).filter((l: { title: string }) => !/no event/i.test(Buffer.from(l.title, "base64").toString()));
  expect(real).toHaveLength(1);
  expect(real[0].start_timestamp).toBe(start / 1000);
});

test('numbered event feed with programme text gets its guide fixtures by label', () => {
  const now = Date.parse('2026-12-05T16:00:00Z');
  const events = [{title:'Walker v Rocha',start:Date.parse('2026-12-05T19:00:00Z'),end:Date.parse('2026-12-05T22:00:00Z'),channels:['Boxing 02']}];
  const r = sportsFixtureEpg('Boxing 02 | Walker v Rocha 19:00', events, now);
  expect(r.source).toBe('sports');
  expect(r.epg_listings?.map(p => atob(p.title))).toContain('Walker v Rocha');
  expect(sportsFixtureEpg('Boxing 03 | Other 23:00', events, now).source).toBe('none');
});

test("HBO Max event channels in the TNT folder always show the website Sports Guide", () => {
  const now = Date.UTC(2026, 11, 18, 12);
  const start = Date.UTC(2026, 11, 18, 20);
  const idle: any = sportsFixtureEpg("HBO Max UK | Event 1", [], now);
  expect(idle.source).toBe("sports");
  expect(idle.epg_listings.map((l: any) => atob(l.title))).toEqual(["No Event Scheduled"]);
  const live: any = sportsFixtureEpg("HBO Max UK | Event 2", [{ title: "Newcastle v Bath", start, channels: ["HBO Max UK | Event 2"] }], now);
  expect(live.source).toBe("sports");
  expect(live.epg_listings.find((l: any) => atob(l.title) === "Newcastle v Bath")?.start_timestamp).toBe(start / 1000);
  // The film channel of the same brand keeps the provider's own guide.
  expect((sportsFixtureEpg("HBO Max", [], now) as any).source).toBe("none");
});
