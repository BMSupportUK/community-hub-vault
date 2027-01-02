import { expect, test } from "bun:test";
import { collectFixtureAttachments, discordFixtureUrl, fixtureCards, isFixturePicturePost, isPremierLeagueGuide, matchingFixturePicture, mergeFixtureCards } from "../src/lib/premier-league-fixture-cards";
import { ukListingInstant } from "../src/lib/import-time";
import { formatSportsListingEvents, parseSportsListingBlock, plainListingToHtml } from "../src/lib/sports-listing-format";
import { assertStableSportsListing } from "../src/lib/public-guide-safety";
import { customerActionAllowed } from "../src/lib/profile-access";
const card = { title: "Arsenal vs Manchester United", date: "Sunday 20 December 2026", time: "16:30", path: "11111111-1111-1111-1111-111111111111/0.png" };
const attachment = { url: "https://cdn.discordapp.com/attachments/123/456/fixture.png?ex=abc", filename: "fixture.png", size: 2000 };

test("pictures are restricted to English Premier League; other sports retain text", () => {
  expect(isPremierLeagueGuide("EPL | Premier League")).toBe(true);
  for (const title of ["NFL Sunday Ticket", "GAA", "Scottish Premier League", "Women Premier League", "Premier League Darts", "NHL"]) {
    expect(isPremierLeagueGuide(title)).toBe(false);
  }
});
test("only bounded real Discord image attachments are retained, including forwarded messages", () => {
  expect(collectFixtureAttachments({ message_snapshots: [{ message: { attachments: [attachment] } }] })).toEqual([attachment]);
  expect(collectFixtureAttachments({ attachments: [attachment, attachment, { ...attachment, size: 11 * 1024 * 1024 }, { ...attachment, filename: "x.exe" }] })).toEqual([attachment]);
});
test("attachment URLs reject non-Discord hosts, credentials and redirects to internal paths", () => {
  expect(discordFixtureUrl(attachment.url)).toBe(true);
  for (const url of ["http://cdn.discordapp.com/attachments/a", "https://cdn.discordapp.com.evil.test/attachments/a", "https://127.0.0.1/attachments/a", "https://cdn.discordapp.com/private", "https://user:pass@cdn.discordapp.com/attachments/a"]) expect(discordFixtureUrl(url)).toBe(false);
});
test("picture matches the same teams and precise UK kick-off; different matches and days fall back to text", () => {
  const picture = { ...card, url: "https://example.test/signed" };
  const utc = ukListingInstant(card.date, card.time)!;
  expect(matchingFixturePicture("Arsenal v Manchester United", utc, [picture])).toEqual(picture);
  expect(matchingFixturePicture("Chelsea v Manchester United", utc, [picture])).toBeUndefined();
  expect(matchingFixturePicture(card.title, utc + 86400000, [picture])).toBeUndefined();
  expect(matchingFixturePicture(card.title, NaN, [picture])).toBeUndefined();
});
test("new picture replaces the same fixture without dropping older fixtures", () => {
  const another = { ...card, title: "Liverpool v Everton", path: card.path.replace("0.png", "1.png") };
  const replacement = { ...card, path: card.path.replace("0.png", "2.webp") };
  expect(mergeFixtureCards([card, another], [replacement])).toEqual([replacement, another]);
});
test("private picture references reject arbitrary storage paths", () => {
  expect(fixtureCards([card])).toEqual([card]);
  expect(fixtureCards([{ ...card, path: "../private/passwords" }])).toEqual([]);
});
test("picture details still round-trip as authoritative EPG text with times and channels", () => {
  const events = [{ title: "Arsenal v Manchester United", date: card.date, time: "16:30", channels: ["Sky Sports Main Event", "Sky Sports Premier League", "Arsenal EPL SD"] }];
  const raw = formatSportsListingEvents(events, { sourceZone: "gmt", guideTitle: "EPL | Premier League" });
  const parsed = parseSportsListingBlock(raw);
  expect(() => assertStableSportsListing(parsed, plainListingToHtml(raw))).not.toThrow();
  expect(parsed[0]?.title).toBe(events[0].title);
  expect(parsed[0]?.channels).toEqual(events[0].channels);
  expect(ukListingInstant(parsed[0]?.date, parsed[0]?.time)).toBe(ukListingInstant(card.date, card.time));
});
test("customer scope allows only the guide picture read, never staff picture imports", () => {
  expect(customerActionAllowed("getGuideFixturePictures")).toBe(true);
  expect(customerActionAllowed("readPremierLeaguePictures")).toBe(false);
});

test("the bot's picture replaces an earlier picture of the same match that day, even with a slightly different kick-off", () => {
  const logo = { title: "Chelsea vs. Aston Villa", date: "Monday, 21 December 2026", time: "19:57", path: "b53c6e7d-9201-4001-910f-bf61c067f626/0.png" };
  const sent = { title: "Chelsea v Aston Villa", date: "Monday, 21 December 2026", time: "20:00", path: "06e1c024-158f-4be2-afc6-da48c05b0a14/0.png" };
  expect(mergeFixtureCards([card, logo], [sent])).toEqual([card, sent]);
  const listed = ukListingInstant(logo.date, logo.time)!;
  expect(matchingFixturePicture("Chelsea v Aston Villa", listed, [{ ...sent, url: "u" }])?.path).toBe(sent.path);
  expect(matchingFixturePicture("Chelsea v Aston Villa", listed + 86400000, [{ ...sent, url: "u" }])).toBeUndefined();
});
test("a newer US-style @ or vs fixture card replaces and overrides the older card for the same match", () => {
  const first = { title: "Washington Capitals @ New York Islanders", date: "Wednesday, 30 December 2026", time: "21:00 GMT", path: "9095f2c4-a2fb-434d-ae30-dbd2c5299a9d/4.png" };
  const newer = { title: "Washington Capitals vs New York Islanders", date: "Wednesday, 30 December 2026", time: "21:00 GMT", path: "96830a8a-b9dc-42e6-a6b1-d122e96fb512/4.png" };
  expect(mergeFixtureCards([first], [newer])).toEqual([newer]);
  const utc = ukListingInstant(first.date, first.time)!;
  expect(matchingFixturePicture(first.title, utc, [{ ...first, url: "old" }, { ...newer, url: "new" }])?.path).toBe(newer.path);
});
test("a text listing with a logo attached is not a fixture picture post", () => {
  expect(isFixturePicturePost("")).toBe(true);
  expect(isFixturePicturePost("20/12/2026")).toBe(true);
  expect(isFixturePicturePost("**## DAZN**\n\n`Monday, 21st December`\n\nChelsea vs. Aston Villa\n- 21-12-2026 7:57 PM until 21-12-2026 10:17 PM - Dazn 2 HD")).toBe(false);
});

test("postponed cards expire after their dated UK day without inventing kick-off times", async () => {
  const { liveFixtureCards } = await import("../src/lib/premier-league-fixture-cards");
  const postponed = { ...card, date: "Saturday, 2 January 2027", time: "POSTPONED", postponed: true };
  expect(liveFixtureCards([postponed], Date.parse("2027-01-02T16:00:00Z"), 10)).toEqual([postponed]);
  expect(liveFixtureCards([postponed], Date.parse("2027-01-03T10:00:00Z"), 10)).toEqual([]);
});
