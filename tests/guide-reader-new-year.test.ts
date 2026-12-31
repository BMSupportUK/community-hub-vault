import { afterEach, expect, setSystemTime, test } from "bun:test";
import { findEarliestEventUtcMs } from "../src/lib/parse-event-times";
import { matchingFixturePicture } from "../src/lib/premier-league-fixture-cards";

afterEach(() => setSystemTime());

const body = "<div>Friday, 1st January</div><div><br></div><div>20:00 GMT</div><div>Leeds United v Everton</div><div>Leeds United EPL SD | Everton EPL SD</div>";
const card = { title: "Leeds United vs Everton", date: "Friday, 1 January 2027", time: "20:00", path: "86eaad81-b5c5-4f9d-a21a-b862c71ec178/0.png", url: "x" };

test("a guide read on New Year's Eve puts a yearless 1st January in the new year and keeps its fixture picture", () => {
  setSystemTime(new Date("2026-12-31T08:40:00Z"));
  const kickOff = findEarliestEventUtcMs(body);
  expect(kickOff).toBe(Date.parse("2027-01-01T20:00:00Z"));
  expect(matchingFixturePicture("Leeds United v Everton", kickOff!, [card])?.path).toBe(card.path);
});

test("a yearless date earlier in the same year stays in that year", () => {
  setSystemTime(new Date("2026-12-31T08:40:00Z"));
  expect(findEarliestEventUtcMs(body.replace("Friday, 1st January", "Sunday, 20th December"))).toBe(Date.parse("2026-12-20T20:00:00Z"));
});
