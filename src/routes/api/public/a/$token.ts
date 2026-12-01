import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { deviceFromUserAgent, clientIpFromHeaders } from "@/lib/device-from-user-agent";
import { logDownload } from "@/lib/download-log.server";
import { isSafeToken, isTransferLive } from "@/lib/app-transfer";

// GET /api/public/a/:token
// Streams the current APK to a device that presents a live transfer token.
// The Downloader app on Fire OS is not signed in, so the token itself is the
// credential: unknown, deleted or expired tokens get a bare 404.

export const Route = createFileRoute("/api/public/a/$token")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const token = (params.token ?? "").toUpperCase();
        if (!isSafeToken(token)) return new Response("Not found", { status: 404 });

        const { tooManyWrongCodes, recordWrongCode } = await import("@/lib/download-guess-limit.server");
        const guessIp = clientIpFromHeaders(request.headers);
        if (await tooManyWrongCodes(supabaseAdmin as never, "app", guessIp)) {
          return new Response("Too many attempts. Try again later.", { status: 429 });
        }
        const nowIso = new Date().toISOString();
        const { data: transfer } = await supabaseAdmin
          .from("app_transfers")
          .select("id, user_id, build_id, expires_at, download_count, last_download_started_at")
          .eq("token", token)
          .maybeSingle();
        if (!transfer || !isTransferLive(transfer.expires_at as string, nowIso)) {
          await recordWrongCode(supabaseAdmin as never, "app", guessIp);
          return new Response("Not found", { status: 404 });
        }

        const { data: build } = await supabaseAdmin
          .from("app_builds")
          .select("app_name, version_name, file_path, file_name, is_available")
          .eq("id", transfer.build_id)
          .maybeSingle();
        if (!build || !build.is_available) return new Response("Not found", { status: 404 });

        const { data: file, error } = await supabaseAdmin.storage
          .from("app-builds")
          .download(build.file_path);
        if (error || !file) return new Response("Not found", { status: 404 });

        const totalBytes = file.size ?? null;

        // Count one download every time a file transfer actually starts from
        // the beginning, whatever client is used. Range resumes/retries of an
        // in-flight download are continuations, not new downloads.
        const rangeHeader = request.headers.get("range");
        const isRangeContinuation = !!rangeHeader && !/^bytes=0-/.test(rangeHeader);

        // Log which device is pulling the file. The Downloader app never signs
        // in, so the user-agent + source IP are the only signals we get.
        const userAgent = request.headers.get("user-agent");
        const deviceLabel = deviceFromUserAgent(userAgent);
        const clientIp = clientIpFromHeaders(request.headers);

        // Downloader apps often probe the link then fetch it again a second
        // later — a restart within 2 minutes is the same download.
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
            last_download_bytes: 0,
            last_download_total_bytes: totalBytes,
          })
          .eq("id", transfer.id);


        // Count bytes as they stream so staff can watch live progress.
        let sent = 0;
        let lastReported = 0;
        const progress = new TransformStream<Uint8Array, Uint8Array>({
          async transform(chunk, controller) {
            controller.enqueue(chunk);
            sent += chunk.byteLength;
            if (sent - lastReported >= 256 * 1024) {
              lastReported = sent;
              await supabaseAdmin
                .from("app_transfers")
                .update({ last_download_bytes: sent, last_download_status: "downloading" })
                .eq("id", transfer.id);
            }
          },
          async flush() {
            await supabaseAdmin
              .from("app_transfers")
              .update({
                last_download_bytes: sent,
                last_download_status:
                  totalBytes && sent < totalBytes ? "incomplete" : "completed",
                last_download_at: new Date().toISOString(),
              })
              .eq("id", transfer.id);
          },
        });

        let name = (build.file_name || "BMSupport.apk").replace(/[^\w.\-]/g, "_");
        // Always hand the device a real .apk filename — otherwise browsers and
        // the Downloader app save it as a .zip.
        if (!/\.apk$/i.test(name)) name = `${name.replace(/\.[^.]*$/, "")}.apk`;
        // Fire TV download managers (Downloader's built-in browser) abort a
        // file with no size, so send an exact Content-Length.
        const FLS = (globalThis as { FixedLengthStream?: new (n: number) => TransformStream<Uint8Array, Uint8Array> }).FixedLengthStream;
        const body = totalBytes && FLS
          ? file.stream().pipeThrough(progress).pipeThrough(new FLS(totalBytes))
          : file.stream().pipeThrough(progress);
        return new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "application/vnd.android.package-archive",
            "Content-Disposition": `attachment; filename="${name}"`,
            "Cache-Control": "no-store",
            ...(totalBytes ? { "Content-Length": String(totalBytes) } : {}),
          },
        });
      },
    },
  },
});
