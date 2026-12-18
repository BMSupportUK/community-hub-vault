// @ts-nocheck — tests run with bun:test.
import { expect, test } from "bun:test";
import { isOfficialSportsChannel } from "./sports-programme-end";

test("official broadcaster quality pipes do not make them event-only feeds", () => {
  for (const name of ["Sky Sports Cricket | FHD |", "Sky Sports Football | HD |", "TNT Sports 1 | FHD |", "Fox Sports 501 | HD |"])
    expect(isOfficialSportsChannel(name)).toBe(true);
  for (const name of ["DAZN CA 18 |", "Sky Sports Cricket | (Events Only)", "Sky Sports Cricket Replay | HD |"])
    expect(isOfficialSportsChannel(name)).toBe(false);
});
test("the provider's singular 'TNT Sport' spelling is still the real TNT channel", () => {
  for (const name of ["TNT Sport 1 | FHD |", "TNT Sport 2 | HD |", "TNT Sport 4 | NowTV |", "TNT Sport 10 | SD |"])
    expect(isOfficialSportsChannel(name)).toBe(true);
  expect(isOfficialSportsChannel("TNT Sport Ultimate 4K UHD (Events Only)")).toBe(false);
});

test("New Zealand 'Sky Sport' channels and USA Network keep the provider's real guide", async () => {
  const { needsSportsEvents } = await import("./real-epg");
  for (const name of ["Sky Sport 1 | FHD |", "Sky Sport 6 | HD |", "Sky Sport Premier League | FHD |", "Sky Sport Select | HD |"])
    expect(isOfficialSportsChannel(name)).toBe(true);
  expect(needsSportsEvents("USA Network", isOfficialSportsChannel("USA Network"), false)).toBe(false);
  expect(needsSportsEvents("Rugby Pass 03 | Newcastle v Bath Rugby 19:45", false, false)).toBe(true);
});
