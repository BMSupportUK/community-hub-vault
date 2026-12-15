import windows from "../../helper-activator/windows-1.0.4.asset.json";
import mac from "../../helper-activator/mac-1.0.4.asset.json";
import android from "../../android-helper-activator/android-1.0.1.asset.json";
import { logDownload } from "@/lib/download-log.server";

export type HelperActivatorPlatform = "windows" | "mac" | "android";
export type HelperActivatorRelease = { version: string; url: string; fileName: string; bytes: number; contentType: string };

const ASSET_URL = /^\/__l5e\/assets-v1\/[0-9a-f-]{36}\/[A-Za-z0-9._-]+$/;
const FILE_NAME = /^[A-Za-z0-9._-]+$/;
const VERSION = /^\d+(\.\d+){1,3}$/;

/** Used only when the saved release cannot be read, so a download never breaks. */
const BUNDLED: Record<HelperActivatorPlatform, HelperActivatorRelease> = {
  windows: { version: "1.0.4", url: windows.url, fileName: windows.original_filename, bytes: windows.size, contentType: windows.content_type },
  mac: { version: "1.0.4", url: mac.url, fileName: mac.original_filename, bytes: mac.size, contentType: mac.content_type },
  android: { version: "1.0.1", url: android.url, fileName: android.original_filename, bytes: android.size, contentType: android.content_type },
};

/**
 * The current release comes from helper_activator_releases, so a new upload is live at once
 * without republishing the website. Only our own release-file addresses are accepted.
 */
export async function currentHelperActivator(platform: HelperActivatorPlatform): Promise<HelperActivatorRelease> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("helper_activator_releases")
      .select("version, asset_url, file_name, file_size, content_type").eq("platform", platform).maybeSingle();
    if (row && ASSET_URL.test(row.asset_url) && FILE_NAME.test(row.file_name) && VERSION.test(row.version) && Number(row.file_size) > 0) {
      return { version: row.version, url: row.asset_url, fileName: row.file_name, bytes: Number(row.file_size), contentType: row.content_type };
    }
  } catch (e) {
    console.error("[helper-activator] release lookup failed", e);
  }
  return BUNDLED[platform];
}

/** Public release binaries only; no customer data or credentials. */
export async function serveHelperActivator(request: Request, platform: HelperActivatorPlatform) {
  const release = await currentHelperActivator(platform);
  if (new URL(request.url).searchParams.get("info") === "1") {
    return Response.json({ version: release.version, bytes: release.bytes, fileName: release.fileName }, { headers: { "cache-control": "no-store" } });
  }
  const headers = new Headers();
  const range = request.headers.get("range");
  if (range) headers.set("range", range);
  const upstream = await fetch(new URL(release.url, request.url), { headers });
  if (![200, 206, 416].includes(upstream.status)) return new Response("Helper Activator download unavailable. Please try again.", { status: 502 });
  const responseHeaders = new Headers({
    "content-type": platform === "android" ? "application/vnd.android.package-archive" : release.contentType,
    "content-disposition": `attachment; filename="${release.fileName}"`,
    "cache-control": "no-store",
    "accept-ranges": "bytes",
  });
  for (const name of ["content-length", "content-range"]) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  if (upstream.status !== 416) await logDownload(request, { source: "remote_helper", appName: `BM Helper Activator (${platform === "windows" ? "Windows" : platform === "mac" ? "Mac" : "Android"})`, version: release.version, bytes: release.bytes });
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}
