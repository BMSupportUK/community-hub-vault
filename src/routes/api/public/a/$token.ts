import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { deviceFromUserAgent, clientIpFromHeaders } from "@/lib/device-from-user-agent";
import { logDownload } from "@/lib/download-log.server";
import { isSafeToken, isTransferLive } from "@/lib/app-transfer";

// GET /api/public/a/:token
// Streams the current APK to a device that presents a live transfer token.
// The Downloader app on Fire OS is not signed in, so the token itself is the
// credential: unknown, deleted or expired tokens get a bare 404.

type DownloadHandlerArgs = { params: { token: string }; request: Request };

function apkHeaders(upstream: Response, name: string) {
  const headers = new Headers({
    "Content-Type": "application/vnd.android.package-archive",
    "Content-Disposition": `attachment; filename="${name}"`,
    "Cache-Control": "no-store",
    "Accept-Ranges": "bytes",
  });
  for (const key of ["content-length", "content-range", "etag", "last-modified"]) {
    const value = upstream.headers.get(key);
    if (value) headers.set(key, value);
  }
  return headers;
}

async function handleDownload({ params, request }: DownloadHandlerArgs) {
  const typed = (params.token ?? "").toUpperCase();
  if (!isSafeToken(typed)) return new Response("Not found", { status: 404 });
  // A personal BM Player code may carry its website PIN: typed straight after the code, or sent by the PIN screen.
  const { splitCodeAndPin } = await import("@/lib/player-install-pin");
  const split = splitCodeAndPin(typed, new URL(request.url).searchParams.get("pin"));

  const { tooManyWrongCodes, recordWrongCode } = await import("@/lib/download-guess-limit.server");
  const guessIp = clientIpFromHeaders(request.headers);
  if (await tooManyWrongCodes(supabaseAdmin as never, "app", guessIp)) {
    return new Response("Too many attempts. Try again later.", { status: 429 });
  }
  const nowIso = new Date().toISOString();
  const findTransfer = async (value: string) => (await supabaseAdmin
    .from("app_transfers")
    .select("id, user_id, build_id, expires_at, download_count, last_download_started_at, pin_hash, pin_verified_at")
    .eq("token", value)
    .maybeSingle()).data;
  let token = typed;
  let transfer = await findTransfer(typed);
  if (!transfer && split.token !== typed) { token = split.token; transfer = await findTransfer(token); }
  if (!transfer || !isTransferLive(transfer.expires_at as string, nowIso)) {
    // BM Support File Manager sends personal Direct Install links here (it upper-cases them).
    const { serveDirectInstallCode } = await import("@/lib/direct-install-download.server");
    const direct = await serveDirectInstallCode(request, token);
    if (direct) return direct;
    await recordWrongCode(supabaseAdmin as never, "app", guessIp);
    return new Response("Not found", { status: 404 });
  }

  // Website PIN: a customer's own BM Player code serves nothing until the PIN from their install guide is entered.
  const { playerPinGate } = await import("@/lib/player-install-pin.server");
  const blocked = await playerPinGate(supabaseAdmin, { id: transfer.id as string, token, pin_hash: transfer.pin_hash, pin_verified_at: transfer.pin_verified_at }, split.pin, request.method);
  if (blocked) return blocked;

  const { data: build } = await supabaseAdmin
    .from("app_builds")
    .select("app_name, version_name, file_path, file_name, is_available")
    .eq("id", transfer.build_id)
    .maybeSingle();
  if (!build || !build.is_available) return new Response("Not found", { status: 404 });

  let name = (build.file_name || "BMSupport.apk").replace(/[^\w.\-]/g, "_");
  // Always hand the device a real .apk filename — otherwise browsers and
  // the Downloader app save it as a .zip.
  if (!/\.apk$/i.test(name)) name = `${name.replace(/\.[^.]*$/, "")}.apk`;

  const { data: signed } = await supabaseAdmin.storage
    .from("app-builds")
    .createSignedUrl(build.file_path, 600, { download: name });
  if (!signed?.signedUrl) return new Response("Not found", { status: 404 });

  const { data: info } = await supabaseAdmin.storage
    .from("app-builds")
    .info(build.file_path)
    .catch(() => ({ data: null }));
  let totalBytes = (info as { size?: number } | null)?.size ?? null;

  // Fetch the storage response immediately instead of buffering the whole APK
  // in the worker. Forwarding Range and HEAD preserves Fire TV probing/resumes,
  // while the streaming response below can report the bytes actually sent.
  const rangeHeader = request.headers.get("range");
  const upstream = await fetch(signed.signedUrl, {
    method: request.method,
    headers: rangeHeader ? { Range: rangeHeader } : undefined,
  });
  const headers = apkHeaders(upstream, name);
  if (upstream.status === 416) return new Response(upstream.body, { status: 416, headers });
  if ((upstream.status !== 200 && upstream.status !== 206) || (request.method === "GET" && !upstream.body)) {
    return new Response("App file unavailable", { status: 502 });
  }

  if (request.method === "HEAD") {
    return new Response(null, { status: upstream.status, headers });
  }

  const contentRange = upstream.headers.get("content-range");
  const rangeMatch = contentRange?.match(/^bytes (\d+)-(\d+)\/(\d+|\*)$/i);
  const rangeStart = rangeMatch?.[1] ? Number(rangeMatch[1]) : 0;
  const rangedTotal = rangeMatch?.[3];
  if (rangedTotal && /^\d+$/.test(rangedTotal)) totalBytes = Number(rangedTotal);
  const isRangeContinuation = upstream.status === 206 && rangeStart > 0;

  // Log which device is pulling the file. The Downloader app never signs in,
  // so the user-agent + source IP are the only signals we get.
  const userAgent = request.headers.get("user-agent");
  const deviceLabel = deviceFromUserAgent(userAgent);
  const clientIp = clientIpFromHeaders(request.headers);

  // Downloader apps often probe the link then fetch it again a second later.
  // A restart within two minutes, or a resumed range, is the same download.
  const lastStart = transfer.last_download_started_at
    ? Date.parse(transfer.last_download_started_at as string)
    : 0;
  const isQuickRepeat = lastStart > 0 && Date.now() - lastStart < 2 * 60 * 1000;
  const countIt = !isRangeContinuation && !isQuickRepeat;

  if (countIt) await logDownload(request, { source: "transfer_link", buildId: transfer.build_id as string, appName: build.app_name || build.file_name, version: build.version_name, userId: transfer.user_id as string, bytes: totalBytes });

  await supabaseAdmin
    .from("app_transfers")
    .update({
      download_count: (transfer.download_count ?? 0) + (countIt ? 1 : 0),
      last_download_user_agent: userAgent,
      last_download_device: deviceLabel,
      last_download_ip: clientIp,
      last_download_at: nowIso,
      last_download_started_at: nowIso,
      last_download_status: "downloading",
      last_download_bytes: rangeStart,
      last_download_total_bytes: totalBytes,
    })
    .eq("id", transfer.id);

  const reportProgress = async (status: "downloading" | "completed" | "incomplete", bytes: number) => {
    try {
      await supabaseAdmin
        .from("app_transfers")
        .update({
          last_download_bytes: bytes,
          last_download_status: status,
          last_download_at: new Date().toISOString(),
        })
        .eq("id", transfer.id);
    } catch {
      // Progress reporting must never interrupt the APK itself.
    }
  };

  // Count bytes as they pass through. A resumed response starts at its range
  // offset, so the website shows progress for the complete file, not this part.
  let sent = rangeStart;
  let lastReported = rangeStart;
  const progress = new TransformStream<Uint8Array, Uint8Array>({
    async transform(chunk, controller) {
      sent += chunk.byteLength;
      // Persist the final status before releasing the last bytes. On a Worker,
      // the response can end before an asynchronous flush update finishes.
      const complete = totalBytes !== null && sent >= totalBytes;
      if (complete || sent - lastReported >= 256 * 1024) {
        lastReported = sent;
        await reportProgress(complete ? "completed" : "downloading", sent);
      }
      controller.enqueue(chunk);
    },
    async flush() {
      await reportProgress(totalBytes !== null && sent < totalBytes ? "incomplete" : "completed", sent);
    },
  });

  const contentLength = Number(upstream.headers.get("content-length") ?? 0);
  const tracked = upstream.body!.pipeThrough(progress);
  const FLS = (globalThis as { FixedLengthStream?: new (n: number) => TransformStream<Uint8Array, Uint8Array> }).FixedLengthStream;
  const body = contentLength > 0 && FLS
    ? tracked.pipeThrough(new FLS(contentLength))
    : tracked;
  return new Response(body, { status: upstream.status, headers });
}

export const Route = createFileRoute("/api/public/a/$token")({
  server: {
    handlers: {
      GET: handleDownload,
      HEAD: handleDownload,
    },
  },
});
