import { expect, test } from "bun:test";
import { nearestYear, parseListingDate, ukListingInstant } from "../src/lib/import-time";

const newYearsEve = Date.UTC(2026, 11, 31, 8, 0);

test("a date posted without a year means its nearest occurrence, across New Year", () => {
  expect(parseListingDate("Friday, 1st January", newYearsEve)).toEqual({ y: 2027, m: 0, d: 1 });
  expect(parseListingDate("January 2", newYearsEve)).toEqual({ y: 2027, m: 0, d: 2 });
  expect(parseListingDate("Thursday 31 December", newYearsEve)).toEqual({ y: 2026, m: 11, d: 31 });
  // Late results posted just after New Year still belong to the old year.
  expect(nearestYear(11, 31, Date.UTC(2027, 0, 1, 9, 0))).toBe(2026);
  expect(nearestYear(9, 3, Date.UTC(2026, 5, 15))).toBe(2026);
});
test("a written year is always kept", () => {
  expect(parseListingDate("Friday 1 January 2026", newYearsEve)).toEqual({ y: 2026, m: 0, d: 1 });
  expect(parseListingDate("01/01/2027", newYearsEve)).toEqual({ y: 2027, m: 0, d: 1 });
  expect(ukListingInstant("Friday 1 January 2027", "12:30")).toBe(Date.UTC(2027, 0, 1, 12, 30));
});
