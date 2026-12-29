import { describe, expect, test } from "bun:test";
import { MAC_PARTS, WINDOWS_PARTS, cleanDesktopPin, desktopNextPart, desktopPartLocked, desktopPinHash, makeDesktopPin } from "../src/lib/desktop-player-install";
import { issueDesktopInstallPin, verifyDesktopInstallPin } from "../src/lib/desktop-player-install.server";

/** Minimal in-memory stand-in for the PIN table. */
function fakeDb() {
  const rows: any[] = [];
  const from = () => {
    const f: [string, string, unknown][] = [];
    let op = "select", patch: any = null, row: any = null;
    const match = (r: any) => f.every(([k, c, v]) => (c === "eq" ? r[c === "eq" ? k : k] === v : c === "gt" ? r[k] > (v as string) : r[k] == null));
    const run = () => {
      if (op === "insert") {
        if (rows.some((r) => r.pin_hash === row.pin_hash)) return { data: null, error: { message: "duplicate key" } };
        const saved = { id: `id-${rows.length + 1}`, download_started_at: null, verified_at: null, ...row }; rows.push(saved); return { data: saved, error: null };
      }
      const hit = rows.filter(match);
      if (op === "delete") { for (const r of hit) rows.splice(rows.indexOf(r), 1); return { error: null }; }
      if (op === "update") { for (const r of hit) Object.assign(r, patch); return { error: null }; }
      return { data: hit[0] ?? null, error: null };
    };
    const chain: any = {
      select: () => chain, insert: (r: any) => { op = "insert"; row = r; return chain; },
      update: (p: any) => { op = "update"; patch = p; return chain; }, delete: () => { op = "delete"; return chain; },
      eq: (k: string, v: unknown) => { f.push([k, "eq", v]); return chain; }, gt: (k: string, v: unknown) => { f.push([k, "gt", v]); return chain; },
      is: (k: string) => { f.push([k, "is", null]); return chain; },
      single: async () => run(), maybeSingle: async () => run(), then: (r: (v: unknown) => unknown) => r(run()),
    };
    return chain;
  };
  return { rows, from };
}

describe("website PIN for Windows and Mac BM Player", () => {
  const now = Date.parse("2026-12-16T09:00:00Z");
  test("both guides go download, open, then PIN", () => {
    for (const parts of [WINDOWS_PARTS, MAC_PARTS]) expect(parts.map((p) => p.id)).toEqual(["download", "open", "pin"]);
  });
  test("the guide waits for the download, then for the PIN, and only moves the part each belongs to", () => {
    expect(desktopPartLocked("download", { downloaded: false, pinAccepted: false })).toBe(true);
    expect(desktopPartLocked("download", { downloaded: true, pinAccepted: false })).toBe(false);
    expect(desktopPartLocked("open", { downloaded: false, pinAccepted: false })).toBe(false);
    expect(desktopPartLocked("pin", { downloaded: true, pinAccepted: false })).toBe(true);
    expect(desktopPartLocked("pin", { downloaded: true, pinAccepted: true })).toBe(false);
    expect(desktopNextPart("download", 0, { downloaded: true, pinAccepted: false })).toBe(1);
    expect(desktopNextPart("open", 1, { downloaded: true, pinAccepted: false })).toBe(1);
    expect(desktopNextPart("pin", 2, { downloaded: true, pinAccepted: true })).toBe(3);
  });
  test("a PIN is six digits however it is typed", () => {
    expect(makeDesktopPin()).toMatch(/^\d{6}$/);
    expect(cleanDesktopPin(" 123 456 ")).toBe("123456");
    expect(cleanDesktopPin("123-456")).toBe("123456");
    expect(cleanDesktopPin("12345")).toBeNull();
    expect(cleanDesktopPin("12345a")).toBeNull();
  });
  test("the right PIN is accepted, a wrong one refused, and only its hash is stored", async () => {
    const db = fakeDb();
    const issued = await issueDesktopInstallPin(db, "u1", "windows", now);
    expect(db.rows[0].pin_hash).toBe(await desktopPinHash("windows", issued.pin));
    expect(JSON.stringify(db.rows)).not.toContain(`"${issued.pin}"`);
    const wrong = issued.pin === "000000" ? "000001" : "000000";
    expect(await verifyDesktopInstallPin(db, "windows", wrong, now)).toBe(false);
    expect(db.rows[0].verified_at).toBeNull();
    expect(await verifyDesktopInstallPin(db, "windows", issued.pin, now)).toBe(true);
    expect(db.rows[0].verified_at).not.toBeNull();
  });
  test("a Windows PIN never opens a Mac install, and a PIN stops working after 24 hours", async () => {
    const db = fakeDb();
    const issued = await issueDesktopInstallPin(db, "u1", "windows", now);
    expect(await verifyDesktopInstallPin(db, "mac", issued.pin, now)).toBe(false);
    expect(await verifyDesktopInstallPin(db, "windows", issued.pin, now + 24 * 60 * 60 * 1000 + 1)).toBe(false);
    expect(await verifyDesktopInstallPin(db, "windows", issued.pin, now + 23 * 60 * 60 * 1000)).toBe(true);
  });
  test("a new PIN replaces the customer's old one for that platform only", async () => {
    const db = fakeDb();
    const first = await issueDesktopInstallPin(db, "u1", "windows", now);
    const mac = await issueDesktopInstallPin(db, "u1", "mac", now);
    const second = await issueDesktopInstallPin(db, "u1", "windows", now);
    if (first.pin !== second.pin) expect(await verifyDesktopInstallPin(db, "windows", first.pin, now)).toBe(false);
    expect(await verifyDesktopInstallPin(db, "windows", second.pin, now)).toBe(true);
    expect(await verifyDesktopInstallPin(db, "mac", mac.pin, now)).toBe(true);
  });
  test("staff can issue installation PINs for multiple manual customers without cancelling earlier PINs", async () => {
    const db = fakeDb();
    const first = await issueDesktopInstallPin(db, "staff", "android", now, false);
    const second = await issueDesktopInstallPin(db, "staff", "android", now, false);
    expect(db.rows).toHaveLength(2);
    expect(await verifyDesktopInstallPin(db, "android", first.pin, now)).toBe(true);
    expect(await verifyDesktopInstallPin(db, "android", second.pin, now)).toBe(true);
    expect(await verifyDesktopInstallPin(db, "windows", first.pin, now)).toBe(false);
  });
});
