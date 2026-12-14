import { describe, expect, it } from "bun:test";
import { isPortalChristmas, portalSnowRunning } from "../src/lib/portal-christmas";

describe("portal Christmas calendar", () => {
  for (const year of [2026, 2027, 2028, 2030]) {
    it(`runs only throughout December ${year}`, () => {
      expect(isPortalChristmas(new Date(`${year}-11-30T23:59:59Z`))).toBe(false);
      expect(isPortalChristmas(new Date(`${year}-12-01T00:00:00Z`))).toBe(true);
      expect(isPortalChristmas(new Date(`${year}-12-31T23:59:59Z`))).toBe(true);
      expect(isPortalChristmas(new Date(`${year + 1}-01-01T00:00:00Z`))).toBe(false);
    });
  }
  it("uses the UK day regardless of an offset in the input", () => {
    expect(isPortalChristmas(new Date("2026-12-01T00:30:00+02:00"))).toBe(false);
    expect(isPortalChristmas(new Date("2026-12-31T23:30:00-02:00"))).toBe(false);
  });
  it("does not show decorations for an invalid date", () => {
    expect(isPortalChristmas(new Date("invalid"))).toBe(false);
  });
});

describe("portal snow motion", () => {
  it("runs on an active visible December home", () => expect(portalSnowRunning(true, false, false, true)).toBe(true));
  it("stops when paused", () => expect(portalSnowRunning(true, true, false, true)).toBe(false));
  it("does not animate for reduced motion", () => expect(portalSnowRunning(true, false, true, true)).toBe(false));
  it("stops while hidden", () => expect(portalSnowRunning(true, false, false, false)).toBe(false));
  it("stops outside December", () => expect(portalSnowRunning(false, false, false, true)).toBe(false));
});