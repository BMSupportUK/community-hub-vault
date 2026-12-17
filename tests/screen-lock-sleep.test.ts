import { describe, expect, it } from "bun:test";
import { computerSlept } from "../src/lib/screen-lock-hash";

describe("computer sleep detection", () => {
  it("treats ten silent seconds on a page in view as sleep", () => {
    expect(computerSlept(1_200, true, false)).toBe(false);
    expect(computerSlept(9_999, true, false)).toBe(false);
    expect(computerSlept(10_000, true, false)).toBe(true);
  });
  it("allows a slowed background page its one-minute ticks", () => {
    expect(computerSlept(65_000, false, false)).toBe(false);
    expect(computerSlept(150_000, false, false)).toBe(true);
  });
  it("never treats a phone's paused background page as sleep", () => {
    expect(computerSlept(3_600_000, false, true)).toBe(false);
  });
  it("a computer's hidden page with a steady beat counts ten silent seconds as sleep", () => {
    expect(computerSlept(1_100, false, false, true)).toBe(false);
    expect(computerSlept(30_000, false, false, true)).toBe(true);
    expect(computerSlept(30_000, false, false, false)).toBe(false);
    expect(computerSlept(3_600_000, false, true, true)).toBe(false);
  });
});
