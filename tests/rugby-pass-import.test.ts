import { expect, test } from "bun:test";
import { isRugbyPassPost, prepareRugbyPassImport } from "../src/lib/rugby-pass-import";
import { parseSportsListingBlock } from "../src/lib/sports-listing-format";
import { parseListingDate } from "../src/lib/import-time";

// The actual sports-bot post received on 27 December, with an explicit date added.
export const rugbyPost = `**VIP | Rugby Pass**
Sunday, 27 December 2026
Rugby Pass 01:
Pau v Clermont Auvergne 13:00
Rugby Club Vannes v La Rochelle 15:00
Ulster v Connacht 17:30
Rugby Pass 02:
Benetton Treviso v Zebre 13:30
Racing 92 v Stade Francais 17:05
Rugby Pass 03:
Edinburgh v Glasgow Warriors 15:00
Toulouse v Toulon 20:05
Rugby Pass 04:
Exeter Chiefs v Saracens 15:05
Bath Rugby v Leicester Tigers 17:30
Rugby Pass 05:
Swansea v Aberavon 15:15
Rugby Pass 06: Munster v Leinster 19:45`;
test("actual Rugby Pass blocks retain all eleven matches with their own times and channels", () => {
  const prepared = prepareRugbyPassImport(rugbyPost, "2026-12-27T10:11:21Z");
  const events = parseSportsListingBlock(prepared.raw);
  expect(prepared.count).toBe(11);
  expect(events.find((event) => event.title === "Munster v Leinster")).toMatchObject({ time: "19:45 GMT", channels: ["Rugby Pass 06"] });
  expect(events.find((event) => event.title === "Bath Rugby v Leicester Tigers")).toMatchObject({ time: "17:30 GMT", channels: ["Rugby Pass 04"] });
  for (const event of events) expect(parseListingDate(event.date)).toEqual({ y: 2026, m: 11, d: 27 });
});
test("undated Rugby Pass listings stay in review instead of using the posting date", () => {
  expect(() => prepareRugbyPassImport(rugbyPost.replace("Sunday, 27 December 2026\n", ""), "2026-12-27T10:11:21Z")).toThrow("Add the match date");
});
test("unrelated rugby guides and fixture pictures do not enter Rugby Pass imports", () => {
  for (const heading of ["National Rugby League", "United Rugby Championship", "Flosports | Rugby", "National League TV"]) {
    expect(isRugbyPassPost(rugbyPost.replace("**VIP | Rugby Pass**", heading))).toBe(false);
  }
  expect(isRugbyPassPost("Rugby Pass\n27 December 2026")).toBe(false);
});
test("missing channels or unparsed timed rows are rejected", () => {
  expect(() => prepareRugbyPassImport(rugbyPost + "\nSky Sports 1 | Other v Match 21:00", "2026-12-27T10:11:21Z")).toThrow();
});