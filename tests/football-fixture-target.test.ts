import { expect, test } from "bun:test";
import { footballFixtureTarget, isFixturePictureGuide } from "../src/lib/football-fixture-target";
import { footballFixtureTarget as publishedTarget } from "../src/lib/football-fixture-target.v2";
for (const [label, destination] of [
  ["iFollow | Championship", "iFollow | Championship"],
  ["EFL | League One", "iFollow | League One"],
  ["League 1", "iFollow | League One"],
  ["EFL League Two", "iFollow | League Two"],
  ["League 2", "iFollow | League Two"],
  ["EFL Trophy", "EFL Trophy Streams"],
  ["EFL Trophy Streams", "EFL Trophy Streams"],
  ["National League", "National League TV"],
  ["National League TV", "National League TV"],
  ["UK | National League", "National League TV"],
  ["English Premier League", "English Premier League TV Channels"],
]) test(`explicit ${label} routes to ${destination}`, () => { expect(footballFixtureTarget(label)).toBe(destination); });
test("unknown, ambiguous and unrelated competitions never guess a league", () => {
  for (const label of ["iFollow", "Mansfield Town v Leyton Orient", "Scottish Championship", "United Rugby Championship", "UEFA European Championship", "League One / League Two", "NFL", "Women Championship", "EFL Competitions", "FA Trophy", "KDM Trophy"]) expect(footballFixtureTarget(label)).toBeNull();
});
test("only the existing three iFollow guide titles gain picture display", () => {
  for (const title of ["iFollow | Championship", "iFollow | League One", "iFollow | League Two"]) expect(isFixturePictureGuide(title)).toBe(true);
  for (const title of ["EFL League One", "Scotland Championship Streams", "NFL"]) expect(isFixturePictureGuide(title)).toBe(false);
});

test("EFL Trophy Streams displays pictures without enabling unrelated competitions", () => {
  expect(isFixturePictureGuide("EFL Trophy Streams")).toBe(true);
  expect(isFixturePictureGuide("KDM Trophy Streams")).toBe(false);
});

test("National League TV pictures do not enable regional leagues or rugby", () => {
  expect(isFixturePictureGuide("National League TV")).toBe(true);
  for (const label of ["National League North", "National League South", "National Rugby League", "Scottish National League", "Aldershot v Tamworth"]) {
    expect(footballFixtureTarget(label)).toBeNull();
    expect(isFixturePictureGuide(label)).toBe(false);
  }
});

test("published v2 fixture routing remains unchanged", () => {
  expect(publishedTarget("EFL Trophy")).toBe("EFL Trophy Streams");
  expect(publishedTarget("League One")).toBe("iFollow | League One");
  expect(publishedTarget("National League TV")).toBeNull();
});
