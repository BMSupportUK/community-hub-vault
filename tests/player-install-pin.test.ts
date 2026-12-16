import { describe, expect, test } from "bun:test";
import { DOWNLOADER_PARTS, playerNextPart, playerPartLocked } from "../src/lib/player-install";
import { FILE_MANAGER_PARTS } from "../src/lib/file-manager-route";
import { isPlayerPin, makePlayerPin, playerPinHash, playerPinPage, playerPinState, splitCodeAndPin } from "../src/lib/player-install-pin";
import { playerPinGate } from "../src/lib/player-install-pin.server";
import { issuePlayerInstallTransfer } from "../src/lib/player-install.server";
import { desktopPinHash, isInstallPinPlatform } from "../src/lib/desktop-player-install";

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
  test("the PIN part is the last part on both routes, after installing and opening BM Player", () => {
    for (const parts of [DOWNLOADER_PARTS, FILE_MANAGER_PARTS]) {
      const ids = parts.map((p) => p.id as string);
      expect(ids.slice(-3)).toEqual(["send", "install", "pin"]);
    }
  });
  test("the guide stays on the PIN part until BM Player accepts the PIN, and moves to it when BM Player opens", () => {
    expect(playerPartLocked("pin", true, false)).toBe(true);
    expect(playerPartLocked("pin", true, true)).toBe(false);
    expect(playerNextPart("pin", 6, false, true)).toBe(7);
    expect(playerNextPart("pin", 6, false, false)).toBe(6);
    expect(playerNextPart("allow", 2, false, true)).toBe(2);
    expect(playerNextPart("install", 5, false, false, true)).toBe(6);
    expect(playerNextPart("install", 5, true, false, false)).toBe(5);
    expect(playerNextPart("send", 4, false, false, true)).toBe(4);
    expect(playerPinState({ pinRequired: true, pinVerified: false, pinAttempts: 5 })).toEqual({ required: true, accepted: false, locked: true });
    expect(playerPinState(null).accepted).toBe(false);
  });
  test("the Android/Amazon app has its own PIN platform, separate from Windows and Mac", async () => {
    expect(isInstallPinPlatform("android")).toBe(true);
    expect(isInstallPinPlatform("firetv")).toBe(false);
    expect(await desktopPinHash("android", "123456")).not.toBe(await desktopPinHash("mac", "123456"));
  });
  test("a new download code carries no download PIN: BM Player asks for the PIN itself", async () => {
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
    expect(link.token).toMatch(/^\d{7}$/);
    expect("pin" in link).toBe(false);
    expect("pin_hash" in inserted).toBe(false);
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
