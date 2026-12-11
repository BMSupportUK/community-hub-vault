import { expect, test } from "bun:test";
import { checkSportsImport } from "../src/lib/sports-import-check";
import { assertStableSportsListing, publicGuideEvents } from "../src/lib/public-guide-safety";
import { formatSportsListingBlock, parseSportsListingBlock, plainListingToHtml } from "../src/lib/sports-listing-format";
import { playerSportsEvents } from "../src/lib/player-sports";

const nowMs = Date.UTC(2026, 11, 11, 15, 50);
// Exact format of queued boxing post 8ed35d41-ed6d-4afe-b932-f4666a473775.
const raw = `**VIP | Boxing**

*Please note, From 11pm its shown on Netflix worldwide, and because there is only 1 broadcaster if there are issues its harder to solve*

${Array.from({ length: 10 }, (_, i) => `Boxing ${String(i + 1).padStart(2, "0")} | Fury vs Joshua |  11pm`).join("\n\n")}

Boxing 11 | Fury vs Joshua | 5.30pm - 8pm Early Premlins

Boxing 12 | Fury vs Joshua | 8pm - 11pm Premlins`;

test("boxing pipe rows preserve all twelve feeds, prelim phases and supplied end times through save", () => {
  const result = checkSportsImport(raw, "gmt", nowMs, "Boxing Streams");
  expect(result.issues).toEqual([]);
  expect(result.events).toHaveLength(12);
  const early = result.events.find((event) => event.channels.includes("Boxing 11"))!;
  const prelims = result.events.find((event) => event.channels.includes("Boxing 12"))!;
  expect(early).toMatchObject({ time: "17:30 GMT", endTime: "20:00 GMT", title: "Fury v Joshua: Early Premlins", channels: ["Boxing 11"] });
  expect(prelims).toMatchObject({ time: "20:00 GMT", endTime: "23:00 GMT", title: "Fury v Joshua: Premlins", channels: ["Boxing 12"] });
  for (let i = 1; i <= 10; i++) {
    expect(result.events.find((event) => event.channels.includes(`Boxing ${String(i).padStart(2, "0")}`))).toMatchObject({ time: "23:00 GMT", title: "Fury v Joshua", channels: [`Boxing ${String(i).padStart(2, "0")}`] });
  }
  const html = plainListingToHtml(result.formatted!);
  expect(() => assertStableSportsListing(result.events, html)).not.toThrow();
  expect(parseSportsListingBlock(html)).toEqual(result.events);
  expect(publicGuideEvents(html)).toHaveLength(12);
  const player = playerSportsEvents([{ title: "Boxing Streams", category: "Boxing", body: html }], nowMs);
  expect(player.find((event) => event.channels.includes("Boxing 11"))?.end).toBe(Date.UTC(2026, 11, 11, 20));
  expect(player.find((event) => event.channels.includes("Boxing 12"))?.end).toBe(Date.UTC(2026, 11, 11, 23));
  expect(player.flatMap((event) => event.channels).sort()).toEqual(Array.from({ length: 12 }, (_, i) => `Boxing ${String(i + 1).padStart(2, "0")}`).sort());
  expect(parseSportsListingBlock(formatSportsListingBlock({ raw: result.formatted, sourceZone: "gmt", nowMs }))).toEqual(result.events);
});

test("previous boxing triple-pipe and trailing-clock layouts remain valid", () => {
  for (const row of ["Boxing 01 | Huni vs. TKV | 18:30", "Boxing 01 | Huni vs. TKV 18:30"]) {
    const result = checkSportsImport(`**VIP | Boxing**\n${row}`, "gmt", nowMs);
    expect(result.issues).toEqual([]);
    expect(result.events[0]).toMatchObject({ time: "18:30 GMT", title: "Huni v TKV", channels: ["Boxing 01"] });
  }
});