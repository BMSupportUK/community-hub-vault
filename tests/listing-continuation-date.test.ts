import { expect, test } from "bun:test";
import { inheritedListingDate } from "../src/lib/listing-continuation-date";
import { formatSportsListingBlock } from "../src/lib/sports-listing-format";

const championship = "# EFL: CHAMPIONSHIP\n\n\n`Friday, 1st January`\n\n\n\n12:30pm UK / 7:30am ET\n**MILLWALL v WOLVES**\n\nSky Sports Football\nSupersport ESPN";
const leagueTwo = "-\n\n\n# EFL: LEAGUE TWO\n\n\n\n\n3:00pm UK / 10:00am ET\n**ACCRINGTON STANLEY v SHREWSBURY TOWN**\n\nSky Sports Football";
const newYearsEve = Date.UTC(2026, 11, 31, 8, 25);

test("an undated post takes the date of the post sent just before it", () => {
  const date = inheritedListingDate(leagueTwo, [championship]);
  expect(date).toBe("Friday, 1st January");
  const body = formatSportsListingBlock({ raw: leagueTwo, date, nowMs: newYearsEve });
  expect(body).toBe("Friday, 1st January\n\n15:00 GMT\nEFL: LEAGUE TWO: ACCRINGTON STANLEY v SHREWSBURY TOWN\nSky Sports Football");
});

test("a post with its own date keeps it, and nothing is carried without an earlier dated post", () => {
  expect(inheritedListingDate(championship, [championship.replace("1st January", "2nd January")])).toBeNull();
  expect(inheritedListingDate(leagueTwo, [])).toBeNull();
  expect(inheritedListingDate(leagueTwo, [leagueTwo])).toBeNull();
});

test("an undated section of one post continues on the date of the section above it", () => {
  const body = formatSportsListingBlock({ raw: `${championship}\n\n${leagueTwo}`, nowMs: newYearsEve });
  expect(body).toBe(
    "Friday, 1st January\n\n12:30 GMT\nEFL: CHAMPIONSHIP: MILLWALL v WOLVES\nSky Sports Football | Supersport ESPN\n\n15:00 GMT\nEFL: LEAGUE TWO: ACCRINGTON STANLEY v SHREWSBURY TOWN\nSky Sports Football",
  );
});

test("the review check shows an undated part on its carried date", async () => {
  const { checkSportsImport } = await import("../src/lib/sports-import-check");
  expect(checkSportsImport(leagueTwo, null, newYearsEve, "EFL League Two", "Friday, 1st January").events.map((event) => event.date)).toEqual(["Friday, 1st January"]);
  expect(checkSportsImport(leagueTwo, null, newYearsEve, "EFL League Two").events.map((event) => event.date)).toEqual(["Thursday, 31st December"]);
});
