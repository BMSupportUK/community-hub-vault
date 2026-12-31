import { beforeEach, describe, expect, mock, test } from "bun:test";
import { FINDER_MANIFEST_PATH, FINDER_PDF_PATH } from "../src/lib/sports-channel-finder";

let channels = [{ name: "NFL 01", category: "US | NFL Sunday Ticket" }];
let sourceFailed = false;
let uploadFailed = false;
let files: Map<string, Blob>;
let writes: string[];
mock.module("../src/lib/playlist-source.server", () => ({ playlistAllChannels: async (fresh: boolean) => {
  expect(fresh).toBe(true);
  if (sourceFailed) throw new Error("Source offline");
  return channels;
} }));
mock.module("../src/integrations/supabase/client.server", () => ({ supabaseAdmin: { storage: { from: (bucket: string) => {
  expect(bucket).toBe("guide-files");
  return {
    download: async (path: string) => ({ data: files.get(path) ?? null, error: files.has(path) ? null : { statusCode: "404" } }),
    upload: async (path: string, data: Uint8Array | string) => {
      if (uploadFailed) return { error: new Error("Upload failed") };
      writes.push(path); files.set(path, new Blob([data])); return { error: null };
    },
  };
} } } }));
const { refreshSportsChannelFinder } = await import("../src/lib/sports-channel-finder-refresh.server");

describe("daily channel finder refresh", () => {
  beforeEach(() => { channels = [{ name: "NFL 01", category: "US | NFL Sunday Ticket" }]; sourceFailed = uploadFailed = false; files = new Map(); writes = []; });
  test("first check creates private PDF and metadata; unchanged check writes metadata only", async () => {
    expect((await refreshSportsChannelFinder()).changed).toBe(true);
    expect(writes).toEqual([FINDER_PDF_PATH, FINDER_MANIFEST_PATH]);
    writes = [];
    expect((await refreshSportsChannelFinder()).changed).toBe(false);
    expect(writes).toEqual([FINDER_MANIFEST_PATH]);
  });
  test("new and removed channels replace the PDF", async () => {
    await refreshSportsChannelFinder(); writes = [];
    channels = [{ name: "NFL 02", category: "US | NFL Sunday Ticket" }];
    expect((await refreshSportsChannelFinder()).changed).toBe(true);
    expect(writes).toEqual([FINDER_PDF_PATH, FINDER_MANIFEST_PATH]);
  });
  test("source failure and empty result retain the existing PDF and check record", async () => {
    await refreshSportsChannelFinder(); const previous = files.get(FINDER_PDF_PATH); writes = [];
    sourceFailed = true;
    await expect(refreshSportsChannelFinder()).rejects.toThrow("Source offline");
    sourceFailed = false; channels = [];
    await expect(refreshSportsChannelFinder()).rejects.toThrow("keeping the existing finder");
    expect(writes).toEqual([]); expect(files.get(FINDER_PDF_PATH)).toBe(previous);
  });
  test("failed PDF upload never records a successful check", async () => {
    uploadFailed = true;
    await expect(refreshSportsChannelFinder()).rejects.toThrow("Could not save");
    expect(files.has(FINDER_MANIFEST_PATH)).toBe(false);
  });
});