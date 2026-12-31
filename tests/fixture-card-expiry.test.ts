import { expect, test } from "bun:test";
import { liveFixtureCards } from "../src/lib/premier-league-fixture-cards";
import { ukListingInstant } from "../src/lib/import-time";
import { GUIDE_STALE_HOURS } from "../src/lib/sports-listing-format";

const card = { title: "Arsenal vs Manchester United", date: "Sunday 20 December 2026", time: "16:30", path: "11111111-1111-1111-1111-111111111111/0.png" };
const kickOff = ukListingInstant(card.date, card.time)!;
const hour = 60 * 60 * 1000;

test("a fixture picture is dropped once its listing has cleared, 10 hours after kick-off", () => {
  expect(GUIDE_STALE_HOURS).toBe(10);
  expect(liveFixtureCards([card], kickOff + 9 * hour, GUIDE_STALE_HOURS)).toEqual([card]);
  expect(liveFixtureCards([card], kickOff + 10 * hour + 1, GUIDE_STALE_HOURS)).toEqual([]);
});
test("upcoming fixtures and pictures with an unreadable date are never dropped", () => {
  const unknown = { ...card, date: "to be confirmed", path: "11111111-1111-1111-1111-111111111111/1.png" };
  expect(liveFixtureCards([card, unknown], kickOff - 48 * hour, GUIDE_STALE_HOURS)).toEqual([card, unknown]);
  expect(liveFixtureCards([card, unknown], kickOff + 500 * hour, GUIDE_STALE_HOURS)).toEqual([unknown]);
});
