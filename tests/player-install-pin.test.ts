import { describe, expect, test } from "bun:test";
import { DOWNLOADER_PARTS, playerNextPart, playerPartLocked } from "../src/lib/player-install";
import { FILE_MANAGER_PARTS } from "../src/lib/file-manager-route";
import { isPlayerPin, makePlayerPin, playerPinHash, playerPinPage, playerPinState, splitCodeAndPin } from "../src/lib/player-install-pin";
import { playerPinGate } from "../src/lib/player-install-pin.server";
import { issuePlayerInstallTransfer } from "../src/lib/player-install.server";

/** Mirrors verify_app_transfer_pin: five wrong tries lock the code. */
function fakeDb(row: { pin_hash: string; verified: boolean; attempts: number }) {
  return {
    row,
    rpc: async (_name: string, args: { _pin_hash: string }) => {
      if (row.verified) return { data: "ok", error: null };
      if (row.attempts >= 5) return { data: "locked", error: null };
      if (args._pin_hash === row.pin_hash) { row.verified = true; return { data: "ok", error: null }; }
      row.attempts += 1;
      return { data: row.attempts >= 5 ? "locked" : "wrong", error: null };
    },
  };
}

describe("website PIN before BM Player downloads", () => {
  test("the PIN part comes straight before the download on both routes", () => {
    for (const parts of [DOWNLOADER_PARTS, FILE_MANAGER_PARTS]) {
      const ids = parts.map((p) => p.id as string);
      expect(ids.indexOf("pin")).toBe(ids.indexOf("send") - 1);
      expect(ids.indexOf("allow")).toBeLessThan(ids.indexOf("pin"));
    }
  });
  test("the guide stays on the PIN part until the Device enters the PIN", () => {
    expect(playerPartLocked("pin", false, false)).toBe(true);
    expect(playerPartLocked("pin", false, true)).toBe(false);
    expect(playerNextPart("pin", 4, false, true)).toBe(5);
    expect(playerNextPart("pin", 4, false, false)).toBe(4);
    expect(playerNextPart("allow", 2, false, true)).toBe(2);
    expect(playerPinState({ pinRequired: true, pinVerified: false, pinAttempts: 5 })).toEqual({ required: true, accepted: false, locked: true });
    expect(playerPinState({ pinRequired: true, pinVerified: true, pinAttempts: 2 }).accepted).toBe(true);
    expect(playerPinState(null).accepted).toBe(false);
  });
  test("a PIN is four digits and a new code is issued with one, storing only its hash", async () => {
    expect(isPlayerPin(makePlayerPin())).toBe(true);
    let inserted: Record<string, unknown> = {};
    const chain: any = {
      select: () => chain, order: () => chain, limit: () => chain, eq: () => chain, like: () => chain, delete: () => chain,
      insert: (row: Record<string, unknown>) => { inserted = row; return chain; },
      maybeSingle: async () => ({ data: { id: "b1", version_name: "6.99" } }),
      single: async () => ({ data: { id: "t1" }, error: null }),
      then: (r: (v: unknown) => unknown) => r({ error: null }),
    };
    const link = await issuePlayerInstallTransfer({ from: () => chain }, "u1");
    expect(isPlayerPin(link.pin)).toBe(true);
    expect(inserted["pin_hash"]).toBe(await playerPinHash(link.token, link.pin));
    expect(JSON.stringify(inserted)).not.toContain(`"${link.pin}"`);
  });
  test("code and PIN typed together, or the PIN screen's own field, are both understood", () => {
    expect(splitCodeAndPin("48392011234")).toEqual({ token: "4839201", pin: "1234" });
    expect(splitCodeAndPin("4839201", "1234")).toEqual({ token: "4839201", pin: "1234" });
    expect(splitCodeAndPin("4839201")).toEqual({ token: "4839201", pin: null });
    expect(splitCodeAndPin("AB23CD", "12")).toEqual({ token: "AB23CD", pin: null });
  });
  test("no PIN or a wrong PIN gives no file; the right PIN does", async () => {
    const hash = await playerPinHash("4839201", "1234");
    const db = fakeDb({ pin_hash: hash, verified: false, attempts: 0 });
    const t = { id: "t1", token: "4839201", pin_hash: hash, pin_verified_at: null };
    const ask = await playerPinGate(db, t, null, "GET");
    expect(ask?.headers.get("content-type")).toContain("text/html");
    expect(await ask?.text()).toContain("Enter your website PIN");
    expect((await playerPinGate(db, t, null, "HEAD"))?.status).toBe(403);
    const wrong = await playerPinGate(db, t, "9999", "GET");
    expect(wrong?.status).toBe(403);
    expect(await wrong?.text()).toContain("not right");
    expect(await playerPinGate(db, t, "1234", "GET")).toBeNull();
  });
  test("five wrong PINs lock the code, even for the right PIN afterwards", async () => {
    const hash = await playerPinHash("4839201", "1234");
    const db = fakeDb({ pin_hash: hash, verified: false, attempts: 0 });
    const t = { id: "t1", token: "4839201", pin_hash: hash, pin_verified_at: null };
    for (let i = 0; i < 5; i++) expect(await playerPinGate(db, t, "0000", "GET")).not.toBeNull();
    const locked = await playerPinGate(db, t, "1234", "GET");
    expect(locked?.status).toBe(403);
    expect(await locked?.text()).toContain("Too many wrong PINs");
  });
  test("an accepted PIN keeps the code open, and links without a PIN are never asked", async () => {
    const never = { rpc: async () => { throw new Error("must not be called"); } };
    expect(await playerPinGate(never, { id: "t1", token: "4839201", pin_hash: "x", pin_verified_at: "2026-12-16T09:00:00Z" }, null, "GET")).toBeNull();
    expect(await playerPinGate(never, { id: "t2", token: "AB23CD", pin_hash: null, pin_verified_at: null }, null, "GET")).toBeNull();
  });
  test("the PIN screen carries the code and never a script", () => {
    const html = playerPinPage("4839201", "ask");
    expect(html).toContain("/api/public/a/4839201");
    expect(html).not.toContain("<script");
  });
});
