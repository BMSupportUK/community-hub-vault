import { expect, test } from "bun:test";
import { formatSportsListingEvents, parseSportsListingBlock, plainListingToHtml, sortSportsListingEvents } from "../src/lib/sports-listing-format";
import { assertStableManualListing } from "../src/lib/public-guide-safety";

const html = (text: string) => text.split("\n").map((line) => (line ? `<div>${line}</div>` : "<div><br></div>")).join("");
const save = (body: string) => {
  const events = sortSportsListingEvents(parseSportsListingBlock(body));
  const formatted = plainListingToHtml(formatSportsListingEvents(events, { channels: [] }));
  assertStableManualListing(events, formatted);
  return parseSportsListingBlock(formatted);
};

test("a manual guide typed with 12-hour UK times saves", () => {
  const saved = save(html("Friday, 1st January 2027\n\n12:30pm UK / 7:30am ET\nMILLWALL v WOLVES\n\nSky Sports Football\nSupersport ESPN\n\n5:30pm UK / 12:30pm ET\nBURNLEY v SHEFFIELD UNITED\n\nSky Sports Football"));
  expect(saved.map((event) => [event.time, event.title, event.channels])).toEqual([
    ["12:30 GMT", "MILLWALL v WOLVES", ["Sky Sports Football", "Supersport ESPN"]],
    ["17:30 GMT", "BURNLEY v SHEFFIELD UNITED", ["Sky Sports Football"]],
  ]);
});

test("a manual save still stops when an event name or channel would change", () => {
  const events = parseSportsListingBlock(html("Friday, 1st January 2027\n\n12:30 GMT\nMILLWALL v WOLVES\nSky Sports Football"));
  const changed = html("Friday, 1st January 2027\n\n12:30 GMT\nMILLWALL v WOLVES\nSky Sports Main Event");
  expect(() => assertStableManualListing(events, changed)).toThrow("Save stopped");
  expect(() => assertStableManualListing(events, html("Friday, 1st January 2027\n\n12:30 GMT\nSky Sports Football\nSky Sports Football"))).toThrow("Save stopped");
});

test("a manual save stops when the start time itself would move", () => {
  expect(() => save(html("Friday, 1st January 2027\n\n7:00pm ET\nBRUINS v RANGERS\nSky Sports Football"))).toThrow("Save stopped");
});
