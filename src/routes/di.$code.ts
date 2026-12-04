import { createFileRoute } from "@tanstack/react-router";
import { normalizeDirectCode } from "@/lib/direct-install";

/**
 * BM Direct Install download for Downloader on the TV. Only a valid, unexpired per-customer
 * link (made on Install Guides) streams the private APK; nothing else is ever exposed.
 */
const expired = () => new Response(
  "<!doctype html><meta name=viewport content='width=device-width'><body style='font-family:sans-serif;background:#121826;color:#f4f6fb;text-align:center;padding:60px'><h1>Link expired</h1><p>Request a new one on the website: bmsupport.uk &rsaquo; Install Guides &rsaquo; BM Direct Install.</p>",
  { status: 410, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
);

export const Route = createFileRoute("/di/$code")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const code = normalizeDirectCode(params.code);
        if (!code) return expired();
        const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
        const { tooManyWrongCodes, recordWrongCode } = await import("@/lib/download-guess-limit.server");
        const { clientIpFromHeaders } = await import("@/lib/device-from-user-agent");
        const { serveDirectInstallCode } = await import("@/lib/direct-install-download.server");
        const guessIp = clientIpFromHeaders(request.headers);
        if (await tooManyWrongCodes(db as never, "direct", guessIp)) {
          return new Response("Too many attempts. Try again later.", { status: 429, headers: { "cache-control": "no-store" } });
        }
        const served = await serveDirectInstallCode(request, code);
        if (served) return served;
        await recordWrongCode(db as never, "direct", guessIp);
        return expired();
      },
    },
  },
});
