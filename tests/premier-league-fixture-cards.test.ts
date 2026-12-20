import { expect, test } from "bun:test";
import { collectFixtureAttachments, discordFixtureUrl, fixtureCards, isPremierLeagueGuide, matchingFixturePicture, mergeFixtureCards } from "../src/lib/premier-league-fixture-cards";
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
