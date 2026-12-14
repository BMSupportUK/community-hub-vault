import { describe, expect, it } from "bun:test";
import { screenLockView, shouldLockScreen } from "../src/lib/screen-lock-hash";

describe("screen lock on app return", () => {
  const now = 1_800_000;

  it("keeps a short return unlocked", () => {
    expect(shouldLockScreen(true, false, now - 30_000, 10, now)).toBe(false);
  });

  it("locks at the ten-minute staff inactivity boundary", () => {
    expect(shouldLockScreen(true, false, now - 599_999, 10, now)).toBe(false);
    expect(shouldLockScreen(true, false, now - 600_000, 10, now)).toBe(true);
  });

  it("honours a saved lock even with recent activity", () => {
    expect(shouldLockScreen(true, true, now - 1, 10, now)).toBe(true);
  });

  it("does not lock when the lock setting is disabled", () => {
    expect(shouldLockScreen(false, true, now - 600_000, 10, now)).toBe(false);
  });

  it("covers protected content throughout the return access check", () => {
    expect(screenLockView(false, true)).toBe("checking");
    expect(screenLockView(false, false)).toBe("content");
  });

  it("shows the lock instead of protected content even while a return check is pending", () => {
    expect(screenLockView(true, true)).toBe("locked");
    expect(screenLockView(true, false)).toBe("locked");
  });
});