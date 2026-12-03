import { expect, test } from "bun:test";
import { issuedCodeVisible, installerStages } from "../src/lib/admin-installer-progress";

test("issued codes disappear exactly 24 hours after issuance", () => {
  const row = { createdAt: "2026-12-03T21:17:00Z", expiresAt: "2026-12-04T21:17:00Z" };
  expect(issuedCodeVisible(row, Date.parse("2026-12-04T21:16:59.999Z"))).toBe(true);
  expect(issuedCodeVisible(row, Date.parse("2026-12-04T21:17:00Z"))).toBe(false);
});

test("each reported stage updates independently without inventing completed steps", () => {
  const row = { installer: "direct" as const, purpose: "install" as const, pinLoggedIn: false, signedInAt: null, permissionAt: null, usedAt: null, completedAt: null };
  expect(installerStages(row).map(s => s.done)).toEqual([false, false, false, false]);
  expect(installerStages({ ...row, signedInAt: "now" }).map(s => s.done)).toEqual([true, false, false, false]);
  expect(installerStages({ ...row, permissionAt: "now" }).map(s => s.done)).toEqual([false, true, false, false]);
  expect(installerStages({ ...row, usedAt: "now" }).map(s => s.done)).toEqual([false, false, true, false]);
  expect(installerStages({ ...row, completedAt: "now" }).map(s => s.done)).toEqual([false, false, false, true]);
});