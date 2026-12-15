import windows from "../../helper-activator/windows-1.0.2.asset.json";
import mac from "../../helper-activator/mac-1.0.2.asset.json";
import android from "../../android-helper-activator/android-1.0.1.asset.json";
import { logDownload } from "@/lib/download-log.server";

/** Public release binaries only; no customer data or credentials. */
export async function serveHelperActivator(request: Request, platform: "windows" | "mac" | "android") {
  const asset = platform === "windows" ? windows : platform === "mac" ? mac : android;
  const headers = new Headers();
  const range = request.headers.get("range");
  if (range) headers.set("range", range);
  const upstream = await fetch(new URL(asset.url, request.url), { headers });
  if (![200, 206, 416].includes(upstream.status)) return new Response("Helper Activator download unavailable. Please try again.", { status: 502 });
  const responseHeaders = new Headers({
    "content-type": platform === "android" ? "application/vnd.android.package-archive" : asset.content_type,
    "content-disposition": `attachment; filename="${asset.original_filename}"`,
    "cache-control": "no-store",
    "accept-ranges": "bytes",
  });
  for (const name of ["content-length", "content-range"]) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  if (upstream.status !== 416) await logDownload(request, { source: "remote_helper", appName: `BM Helper Activator (${platform === "windows" ? "Windows" : platform === "mac" ? "Mac" : "Android"})`, version: platform === "android" ? "1.0.1" : "1.0.2", bytes: asset.size });
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}