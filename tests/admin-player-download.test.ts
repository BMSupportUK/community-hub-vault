import { expect, test } from "bun:test";
import { issueAdminPlayerDownload } from "../src/lib/admin-player-download.server";
import { decryptPin } from "../src/lib/enabler-pin-crypto.server";
import { isSafeToken, isTransferLive } from "../src/lib/app-transfer";
import { adminInstallerCodeSchema } from "../src/lib/admin-installer-code";
import { installerStages } from "../src/lib/admin-installer-progress";

function fakeDb(failSave = false) {
  const writes: { table: string; action: string; data?: any; filters: unknown[] }[] = [];
  let serial = 0;
  return { writes, from(table: string) {
    let action = "read", data: any; const filters: unknown[] = [];
    const q: any = {
      select() { return q; }, eq(...args: unknown[]) { filters.push(args); return q; }, not() { return q; }, order() { return q; }, limit() { return q; },
      insert(value: any) { action = "insert"; data = value; return q; },
      update(value: any) { action = "update"; data = value; return q; }, delete() { action = "delete"; return q; },
      maybeSingle: async () => ({ data: { id: "current-player" }, error: null }),
      single: async () => { writes.push({ table, action, data, filters }); return { data: { id: `row-${++serial}` }, error: null }; },
      then(resolve: any) { writes.push({ table, action, data, filters }); return Promise.resolve({ error: failSave && action === "update" ? { message: "failed" } : null }).then(resolve); },
    };
    return q;
  } };
}

test("no-account BM Player issuance accepts only installation, without app selections", () => {
  const input = { name: "Customer reference", device: "amazon", installer: "player", purpose: "install", appPaths: [] };
  expect(adminInstallerCodeSchema.safeParse(input).success).toBe(true);
  expect(adminInstallerCodeSchema.safeParse({ ...input, purpose: "support" }).success).toBe(false);
});

test("each customer gets a separate 24-hour current BM Player transfer, not PINs or handoffs", async () => {
  const db = fakeDb(); const now = Date.parse("2026-12-13T16:00:00Z");
  const first = await issueAdminPlayerDownload(db, "issuer", "Customer one", "amazon", "test-key", now);
  const second = await issueAdminPlayerDownload(db, "issuer", "Customer two", "android", "test-key", now);
  expect(first.transferId).not.toBe(second.transferId);
  expect(first.code).not.toBe(second.code);
  expect(isSafeToken(first.code)).toBe(true);
  expect(first.downloaderUrl).toBe(`https://bmsupport.uk/a/${first.code}`);
  expect(first.expiresAt).toBe("2026-12-14T16:00:00.000Z");
  expect(isTransferLive(first.expiresAt, "2026-12-14T16:00:00.000Z")).toBe(false);
  expect(db.writes.filter(w => w.table === "app_transfers" && w.action === "insert").map(w => w.data.build_id)).toEqual(["current-player", "current-player"]);
  expect(db.writes.some(w => w.action === "delete" || w.table === "enabler_login_pins" || w.table === "enabler_handoffs")).toBe(false);
  const encrypted = db.writes.find(w => w.action === "update")?.data.display_encrypted;
  expect(JSON.parse(await decryptPin(encrypted, "test-key")).transferId).toBe(first.transferId);
});

test("a failed encrypted display save removes only this issuance and transfer", async () => {
  const db = fakeDb(true);
  await expect(issueAdminPlayerDownload(db, "issuer", "Customer", "amazon", "test-key")).rejects.toThrow("Couldn't save the download link");
  expect(db.writes.filter(w => w.action === "delete").map(w => [w.table, w.filters])).toEqual([
    ["app_transfers", [["id", "row-2"], ["user_id", "issuer"]]], ["admin_enabler_issues", [["id", "row-1"]]],
  ]);
});

test("BM Player progress reports downloads, never installation, sign-in or linking", () => {
  const row = { installer: "player" as const, purpose: "install" as const, pinLoggedIn: false, signedInAt: null, permissionAt: null, usedAt: null, completedAt: null };
  expect(installerStages(row).map(s => s.done)).toEqual([true, false, false]);
  expect(installerStages({ ...row, usedAt: "started", completedAt: "downloaded" })).toEqual([
    { label: "BM Player link issued", done: true }, { label: "Download started", done: true }, { label: "BM Player downloaded", done: true },
  ]);
});
