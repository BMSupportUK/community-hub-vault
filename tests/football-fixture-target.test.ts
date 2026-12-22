import { expect, test } from "bun:test";
import { footballFixtureTarget, isFixturePictureGuide } from "../src/lib/football-fixture-target";
for (const [label, destination] of [
  ["iFollow | Championship", "iFollow | Championship"],
  ["EFL | League One", "iFollow | League One"],
  ["League 1", "iFollow | League One"],
  ["EFL League Two", "iFollow | League Two"],
  ["League 2", "iFollow | League Two"],
  ["EFL Trophy", "EFL Trophy Streams"],
  ["EFL Trophy Streams", "EFL Trophy Streams"],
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
