import { describe, expect, test } from "bun:test";
import { sportsFinderChannels, finderGroups, finderLabel } from "../src/lib/sports-channel-finder";
import { createFinderPdf } from "../src/lib/sports-channel-finder-pdf.server";

describe("Sports Channel Finder", () => {
  test("added and removed channels follow the current catalogue", () => {
    const old = sportsFinderChannels([{ name: "NFL 01", category: "US | NFL Sunday Ticket" }]);
    const current = sportsFinderChannels([{ name: "NFL 02", category: "US | NFL Sunday Ticket" }]);
    expect(finderGroups(old)[0]?.labels).toBe("NFL 1");
    expect(finderGroups(current)[0]?.labels).toBe("NFL 2");
  });
  test("excludes adult, entertainment, radio, test, separators and Amazon series", () => {
    expect(sportsFinderChannels([
      { name: "=== Sports ===", category: "US | Sports" },
      { name: "XXX Sports", category: "US | Sports" },
      { name: "Sky", category: "Test Sports" },
      { name: "Series 1", category: "VIP | Amazon Prime Series" },
      { name: "Music", category: "Radio Sports" },
      { name: "Entertainment", category: "UK | Entertainment" },
    ])).toEqual([]);
  });
  test("numbered ranges preserve missing feeds", () => {
    const channels = sportsFinderChannels([1, 2, 4].map((n) => ({ name: `NFL 0${n} | (Events Only)`, category: "US | NFL Sunday Ticket" })));
    expect(finderGroups(channels)[0]?.labels).toBe("NFL 1-2, 4");
  });
  test("daily event titles are reduced to their stable numbered slots", () => {
    expect(finderLabel("01 | 00:00 Trackside Live!")).toBe("Event 1");
  });
  test("generic PDF has no BM Support or BM Player references", () => {
    const pdf = createFinderPdf([{ name: "Sky Sports Football", category: "UK | Sky Sports" }], "2026-12-31T06:00:00Z", true);
    const text = new TextDecoder().decode(pdf);
    expect(text.startsWith("%PDF-")).toBe(true);
    expect(text).not.toContain("BM Support"); expect(text).not.toContain("BM Player");
    expect(text).toContain("Sports Channel Finder");
  });
});