import { describe, expect, test } from "bun:test";
import { DOWNLOADER_PARTS, playerDownloadFinished, playerDownloadSeen, playerDownloaderAddress, playerPartLocked, playerNextPart, playerOpenedAfterDownload, sameConnection, playerInstallLinkedDevices, playerInstallSubscriptionActive } from "../src/lib/player-install";
import { FILE_MANAGER_PARTS } from "../src/lib/file-manager-route";
import { issuePlayerInstallTransfer } from "../src/lib/player-install.server";

describe("BM Player install guide", () => {
  test("already-linked notice includes only confirmed Android/Amazon Devices on the selected profile", () => {
    const linked = { platform: "firetv", linked_at: "2026-12-13T15:00:00Z", credential_id: "p1", iptv_username: "login1" };
    const devices = [linked, { ...linked, platform: "android" }, { ...linked, platform: "windows" }, { ...linked, platform: "phone" }, { ...linked, linked_at: null }, { ...linked, credential_id: "p2" }, { ...linked, iptv_username: null }];
    expect(playerInstallLinkedDevices(devices, { id: "p1", login: "login1" })).toEqual([linked, { ...linked, platform: "android" }]);
    expect(playerInstallLinkedDevices(devices, null)).toEqual([]);
  });
  test("legacy links match the selected login but explicit other-profile ownership never falls back", () => {
    const legacy = { platform: "android", linked_at: "2026-12-13T15:00:00Z", credential_id: null, iptv_username: " login1 " };
    expect(playerInstallLinkedDevices([legacy, { ...legacy, credential_id: "p2" }, { ...legacy, iptv_username: "login2" }], { id: "p1", login: "login1" })).toEqual([legacy]);
  });
  test("ready to watch requires a current subscription, not an expired or unknown one", () => {
    const now = Date.parse("2026-12-13T16:31:00Z");
    expect(playerInstallSubscriptionActive("2026-12-14T00:00:00Z", now)).toBe(true);
    expect(playerInstallSubscriptionActive("2026-12-13T16:31:00Z", now)).toBe(false);
    expect(playerInstallSubscriptionActive("2026-12-12T00:00:00Z", now)).toBe(false);
    expect(playerInstallSubscriptionActive(null, now)).toBe(false);
    expect(playerInstallSubscriptionActive("invalid", now)).toBe(false);
  });
  test("completed download advances only the download part, never permissions or installation", () => {
    expect(playerNextPart("send", 2, true)).toBe(3);
    expect(playerNextPart("send", 3, true)).toBe(4);
    expect(playerNextPart("send", 2, false)).toBe(2);
    expect(playerNextPart("allow", 1, true)).toBe(1);
    expect(playerNextPart("install", 3, true)).toBe(3);
  });
  test("both routes allow unknown apps before downloading, then install BM Player", () => {
    expect(DOWNLOADER_PARTS.map((p) => p.id)).toEqual(["manager", "developer", "allow", "access", "pin", "send", "install"]);
    for (const parts of [DOWNLOADER_PARTS, FILE_MANAGER_PARTS]) {
      const ids = parts.map((p) => p.id as string);
      expect(ids.indexOf("developer")).toBe(ids.indexOf("allow") - 1);
      expect(ids.indexOf("allow")).toBeLessThan(ids.indexOf("send"));
      expect(ids.at(-1)).toBe("install");
    }
  });
  test("no step names the installer app", () => {
    for (const p of [...DOWNLOADER_PARTS, ...FILE_MANAGER_PARTS]) expect(`${p.label} ${p.next}`).not.toMatch(/Direct Install|Installer/i);
  });
  test("the download part stays locked until the Device starts downloading", () => {
    expect(playerPartLocked("send", false)).toBe(true);
    expect(playerPartLocked("send", true)).toBe(false);
    expect(playerPartLocked("allow", false)).toBe(false);
    expect(playerDownloadSeen(null)).toBe(false);
    expect(playerDownloadSeen({ status: null, downloads: 0 })).toBe(false);
    expect(playerDownloadSeen({ status: "downloading", downloads: 0 })).toBe(true);
    expect(playerDownloadSeen({ status: null, downloads: 1 })).toBe(true);
    expect(playerDownloadFinished({ status: "downloading" })).toBe(false);
    expect(playerDownloadFinished({ status: "completed" })).toBe(true);
  });
  test("Downloader address is the short typed form", () => {
    expect(playerDownloaderAddress("4839201")).toBe("bmsupport.uk/4839201");
  });
});

function fakeDb(build: { id: string; version_name: string } | null) {
  const calls: any[] = [];
  const db = {
    calls,
    from(table: string) {
      const q: any = { table, filters: {} as Record<string, unknown> };
      const chain: any = {
        select: () => chain, order: () => chain, limit: () => chain,
        eq: (k: string, v: unknown) => { q.filters[k] = v; return chain; },
        like: (k: string, v: unknown) => { q.filters[k] = v; return chain; },
        delete: () => { q.op = "delete"; calls.push(q); return chain; },
        insert: (row: unknown) => { q.op = "insert"; q.row = row; calls.push(q); return chain; },
        maybeSingle: async () => { calls.push({ ...q, op: "read" }); return { data: build }; },
        single: async () => ({ data: { id: "t1" }, error: null }),
        then: (r: (v: unknown) => unknown) => r({ error: null }),
      };
      return chain;
    },
  };
  return db;
}

describe("BM Player download code", () => {
  test("serves BM Player, never the installer app, as a 7-digit 24-hour code", async () => {
    const db = fakeDb({ id: "b1", version_name: "6.97" });
    const now = Date.parse("2026-12-13T15:00:00Z");
    const r = await issuePlayerInstallTransfer(db, "u1", now);
    expect(db.calls.find((c) => c.op === "read").filters["app_name"]).toBe("BM Player");
    expect(r.token).toMatch(/^\d{7}$/);
    expect(r.expiresAt).toBe("2026-12-14T15:00:00.000Z");
    expect(r.version).toBe("6.97");
    const insert = db.calls.find((c) => c.op === "insert");
    expect(insert.row).toMatchObject({ user_id: "u1", build_id: "b1", token: r.token });
    expect(db.calls.find((c) => c.op === "delete").filters).toEqual({ user_id: "u1", build_id: "b1", token: "_______" });
  });
  test("refuses when BM Player is not available", async () => {
    await expect(issuePlayerInstallTransfer(fakeDb(null), "u1")).rejects.toThrow("BM Player isn't available");
  });
});

describe("BM Player opened detection", () => {
  const download = { ip: "81.2.69.160", startedAt: "2026-12-13T15:00:00Z" };
  const dev = (o: Partial<{ ip: string | null; createdAt: string; platform: string }>) => ({ ip: "81.2.69.160", createdAt: "2026-12-13T15:04:00Z", platform: "firetv", ...o });
  test("a new player on the downloading connection after the download counts as opened", () => {
    expect(playerOpenedAfterDownload(download, [dev({})])).toBe(true);
  });
  test("another connection, an older player, a computer player or no download never count", () => {
    expect(playerOpenedAfterDownload(download, [dev({ ip: "81.2.69.161" })])).toBe(false);
    expect(playerOpenedAfterDownload(download, [dev({ createdAt: "2026-12-13T14:59:00Z" })])).toBe(false);
    expect(playerOpenedAfterDownload(download, [dev({ platform: "windows" })])).toBe(false);
    expect(playerOpenedAfterDownload(download, [dev({ ip: null })])).toBe(false);
    expect(playerOpenedAfterDownload({ ip: null, startedAt: download.startedAt }, [dev({})])).toBe(false);
    expect(playerOpenedAfterDownload({ ip: download.ip, startedAt: null }, [dev({})])).toBe(false);
  });
  test("IPv6 matches on the home network, not a neighbouring one", () => {
    expect(sameConnection("2a02:c7c:1234:5600:1::1", "2A02:C7C:1234:5600:abcd::9")).toBe(true);
    expect(sameConnection("2a02:c7c:1234:5600:1::1", "2a02:c7c:1234:5700:1::1")).toBe(false);
    expect(sameConnection("2a02::1", "2a02::2")).toBe(false);
  });
});
