import { sportsFinderChannels, FINDER_MANIFEST_PATH, FINDER_PDF_PATH, type FinderManifest } from "./sports-channel-finder";
import { createFinderPdf } from "./sports-channel-finder-pdf.server";

/** Called only from the secured workflow engine, never exposed as a public server function. */
export async function refreshSportsChannelFinder() {
  const { playlistAllChannels } = await import("./playlist-source.server");
  const channels = sportsFinderChannels(await playlistAllChannels(true));
  if (!channels.length) throw new Error("No sports channels returned; keeping the existing finder.");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(channels)));
  const fingerprint = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const bucket = supabaseAdmin.storage.from("guide-files");
  const previous = await bucket.download(FINDER_MANIFEST_PATH);
  let manifest: FinderManifest | null = null;
  if (previous.data) manifest = JSON.parse(await previous.data.text()) as FinderManifest;
  else if (previous.error && !["404", "400"].includes(String((previous.error as { statusCode?: string }).statusCode))) throw new Error("Could not check the existing finder.");
  const checkedAt = new Date().toISOString();
  const changed = manifest?.fingerprint !== fingerprint;
  if (changed) {
    const upload = await bucket.upload(FINDER_PDF_PATH, createFinderPdf(channels, checkedAt), { upsert: true, contentType: "application/pdf", cacheControl: "0" });
    if (upload.error) throw new Error("Could not save the updated channel finder.");
  }
  const next: FinderManifest = { fingerprint, checkedAt, updatedAt: changed ? checkedAt : manifest!.updatedAt, channels: channels.length, categories: new Set(channels.map((channel) => channel.category)).size, path: FINDER_PDF_PATH };
  const saved = await bucket.upload(FINDER_MANIFEST_PATH, JSON.stringify(next), { upsert: true, contentType: "application/json", cacheControl: "0" });
  if (saved.error) throw new Error("Could not save the finder check date.");
  return { changed, checkedAt, channels: next.channels, categories: next.categories };
}