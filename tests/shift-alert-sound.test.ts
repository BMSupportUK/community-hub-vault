import { expect, test } from "bun:test";
import { createShiftSoundClaimer, shiftAlertSoundEvent } from "../src/lib/shift-alert-sound";

function savedHistory() {
  const data = new Map<string, string>();
  return { read: (key: string) => data.get(key) ?? null, write: (key: string, value: string) => data.set(key, value) };
}

test("refresh does not replay shift start, warning or ended audio", () => {
  const storage = savedHistory();
  for (const key of ["slot:start:warn", "slot:start:over", "slot:end:warn", "slot:end:over"]) {
    expect(createShiftSoundClaimer(storage)("staff", key, 1000)).toBe(true);
    expect(createShiftSoundClaimer(storage)("staff", key, 1000)).toBe(false);
  }
});

test("end warning never consumes the actual shift-end question sound", () => {
  const storage = savedHistory();
  expect(createShiftSoundClaimer(storage)("staff", "slot:end:warn", 1000)).toBe(true);
  expect(createShiftSoundClaimer(storage)("staff", "slot:end:over", 1000)).toBe(true);
  expect(createShiftSoundClaimer(storage)("staff", "slot:end:over", 1000)).toBe(false);
});

test("another staff member, another slot and a rescheduled shift have independent audio", () => {
  const claim = createShiftSoundClaimer(savedHistory());
  expect(claim("staff", "slot:end:over", 1000)).toBe(true);
  expect(claim("other", "slot:end:over", 1000)).toBe(true);
  expect(claim("staff", "next:end:over", 1000)).toBe(true);
  expect(claim("staff", "slot:end:over", 2000)).toBe(true);
  expect(claim("staff", "slot:end:over", 1000)).toBe(false);
});

test("blocked storage prevents remount replays without crashing", () => {
  const claim = createShiftSoundClaimer({ read: () => { throw Error("blocked"); }, write: () => { throw Error("blocked"); } });
  expect(claim("staff", "slot:end:over", 1000)).toBe(true);
  expect(claim("staff", "slot:end:over", 1000)).toBe(false);
});

test("corrupt history recovers and survives a refresh", () => {
  const storage = savedHistory();
  storage.write("bm-shift-audio-v1:staff", "broken");
  expect(createShiftSoundClaimer(storage)("staff", "slot:end:over", 1000)).toBe(true);
  expect(createShiftSoundClaimer(storage)("staff", "slot:end:over", 1000)).toBe(false);
});

test("the still-working question plays its ended clip even after the ten-minute warning", () => {
  const end = Date.parse("2026-10-20T18:00:00Z");
  const warning = shiftAlertSoundEvent("today", "end", end, end - 600_000, false);
  const prompt = shiftAlertSoundEvent("today", "end", end, end, true);
  expect(warning?.tone).toBe("shift_end");
  expect(prompt?.tone).toBe("shift_over");
  expect(prompt?.key).not.toBe(warning?.key);
  const seen = new Set([warning?.key]);
  expect(seen.has(prompt?.key)).toBe(false);
  seen.add(prompt?.key);
  expect(seen.has(shiftAlertSoundEvent("today", "end", end, end + 1000, true)?.key)).toBe(true);
});

test("end sound waits for the visible question instead of being consumed in the background", () => {
  expect(shiftAlertSoundEvent("today", "end", 1000, 1000, false)).toBeNull();
  expect(shiftAlertSoundEvent("today", "end", 1000, 2000, true)?.tone).toBe("shift_over");
});
import { test as lateTest, expect as lateExpect } from "bun:test";
import { shiftAlertSoundEvent as lateEvent } from "../src/lib/shift-alert-sound";
lateTest("ending-soon warning is skipped in the final 2 minutes", () => {
  lateExpect(lateEvent("s", "end", 100_000, 0, false)).toBeNull();
  lateExpect(lateEvent("s", "end", 600_000, 0, false)?.tone).toBe("shift_end");
});
