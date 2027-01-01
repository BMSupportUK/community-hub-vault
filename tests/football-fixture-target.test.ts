import { expect, test } from "bun:test";
import { footballFixtureTarget, fixtureGuideNames, isWholePictureGuide, isFixturePictureGuide } from "../src/lib/football-fixture-target";
test("Scottish Premier League cards target Streams only with an explicit league", () => {
  for (const label of ["Scottish Premier League", "Scotland Premier League Streams", "Scottish Premiership", "UK | Scotland Premiership", "VIP | Scottish Premier League Streams", "SC | Scottish Premiership"]) expect(footballFixtureTarget(label)).toBe("Scotland Premier League Streams");
  for (const label of ["Scotland Premier League Channels", "Scottish Championship", "Scottish Cup", "Premiership Rugby", "Celtic v Rangers", "SPFL"]) expect(footballFixtureTarget(label)).toBeNull();
  expect(isFixturePictureGuide("Scotland Premier League Streams")).toBe(true);
  expect(isFixturePictureGuide("Scotland Premier League Channels")).toBe(false);
  expect(fixtureGuideNames("Scotland Premier League Streams")).toEqual(["Scotland Premier League Streams"]);
});
test("Cymru fixture pictures target only the explicit Cymru TV guide", () => {
  for (const label of ["Cymru TV", "Cymru Football TV", "UK | Cymru TV", "VIP | Cymru Football TV"]) expect(footballFixtureTarget(label)).toBe("Cymru Football TV");
  for (const label of ["Cymru", "Cymru Premier", "Welsh Rugby", "Barry Town v Caernarfon", "Cymru TV 01"]) expect(footballFixtureTarget(label)).toBeNull();
  expect(isFixturePictureGuide("Cymru Football TV")).toBe(true);
  expect(isWholePictureGuide("Cymru Football TV")).toBe(true);
  expect(fixtureGuideNames("Cymru Football TV")).toEqual(["Cymru Football TV"]);
});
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
test("Rugby Pass picture routing is explicit and enabled only for the new importer", () => {
  for (const label of ["Rugby Pass", "VIP | Rugby Pass", "UK | Rugby Pass"]) {
    expect(footballFixtureTarget(label)).toBeNull();
    expect(footballFixtureTarget(label, true)).toBe("Rugby Pass");
  }
  expect(footballFixtureTarget("United Rugby Championship", true)).toBeNull();
  expect(isFixturePictureGuide("Rugby Pass")).toBe(true);
});


test("NFL Sunday cards target Game Pass only and show complete pictures", () => {
  for (const label of ["NFL Game Pass", "NFL Games Pass", "NFL Sunday Ticket", "NFL Sunday Games", "VIP | NFL Game Pass"]) {
    expect(footballFixtureTarget(label, true, true)).toBe("NFL Games Pass");
    expect(footballFixtureTarget(label, true)).toBeNull();
  }
  for (const title of ["NFL Game Pass", "NFL Games Pass"]) {
    expect(isFixturePictureGuide(title)).toBe(true);
    expect(isWholePictureGuide(title)).toBe(true);
  }
  expect(fixtureGuideNames("NFL Games Pass")).toEqual(["NFL Games Pass", "NFL Game Pass"]);
  for (const label of ["NFL", "NFL Channels", "NFL Network", "Cowboys at Rams", "College Football"]) {
    expect(footballFixtureTarget(label, true, true)).toBeNull();
    expect(isFixturePictureGuide(label)).toBe(false);
  }
});


test("NBA League Pass cards route explicitly and show whole pictures", () => {
  for (const label of ["NBA League Pass", "VIP | NBA League Pass", "USA | NBA League Pass", "UK | NBA League Pass"]) {
    expect(footballFixtureTarget(label, true, true, true)).toBe("NBA League Pass");
    expect(footballFixtureTarget(label, true, true)).toBeNull();
  }
  expect(isFixturePictureGuide("NBA League Pass")).toBe(true);
  expect(isWholePictureGuide("NBA League Pass")).toBe(true);
  expect(fixtureGuideNames("NBA League Pass")).toEqual(["NBA League Pass"]);
  for (const label of ["NBA Channels", "NBA", "WNBA League Pass", "Lakers at Celtics"]) {
    expect(footballFixtureTarget(label, true, true, true)).toBeNull();
    expect(isFixturePictureGuide(label)).toBe(false);
  }
});


test("NHL Center Ice cards route explicitly and show whole pictures", () => {
  for (const label of ["NHL Center Ice", "Center Ice", "US | NHL Center Ice", "USA | Center Ice", "VIP | NHL Center Ice"]) {
    expect(footballFixtureTarget(label, true, true, true, true)).toBe("NHL Center Ice");
    expect(footballFixtureTarget(label, true, true, true)).toBeNull();
  }
  expect(isFixturePictureGuide("NHL Center Ice")).toBe(true);
  expect(isWholePictureGuide("NHL Center Ice")).toBe(true);
  expect(fixtureGuideNames("NHL Center Ice")).toEqual(["NHL Center Ice"]);
  for (const label of ["NHL", "NHL Channels", "NHL Set 2", "NHL Center Ice 01", "Bruins at Capitals"]) {
    expect(footballFixtureTarget(label, true, true, true, true)).toBeNull();
    expect(isFixturePictureGuide(label)).toBe(false);
  }
});
