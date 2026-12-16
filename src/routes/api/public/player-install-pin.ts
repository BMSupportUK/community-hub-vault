import { createFileRoute } from "@tanstack/react-router";
import { DESKTOP_PIN_NO, DESKTOP_PIN_OK, DESKTOP_PIN_WAIT, cleanDesktopPin, isInstallPinPlatform } from "@/lib/desktop-player-install";

/**
 * The Windows installer and the first opening of the Mac and Android/Amazon apps ask here whether a website PIN is right.
 * Callers are not signed in, so the PIN is the only credential: wrong tries are limited per connection
 * and the answer is a bare marker, never customer data. Always 200 so simple tools read the body.
 */
const answer = (text: string) => new Response(text, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });

async function check(request: Request) {
  const url = new URL(request.url);
  let platform: unknown = url.searchParams.get("platform");
  let pin: unknown = url.searchParams.get("pin");
  if (request.method === "POST") {
    const body = await request.json().catch(() => null) as { platform?: unknown; pin?: unknown } | null;
    platform = body?.platform ?? platform;
    pin = body?.pin ?? pin;
  }
  const cleaned = cleanDesktopPin(pin);
  if (!isInstallPinPlatform(platform) || !cleaned) return answer(DESKTOP_PIN_NO);
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { tooManyWrongCodes, recordWrongCode } = await import("@/lib/download-guess-limit.server");
  const { clientIpFromHeaders } = await import("@/lib/device-from-user-agent");
  const { verifyDesktopInstallPin } = await import("@/lib/desktop-player-install.server");
  const ip = clientIpFromHeaders(request.headers);
  if (await tooManyWrongCodes(db as never, "desktop-pin", ip)) return answer(DESKTOP_PIN_WAIT);
  if (await verifyDesktopInstallPin(db, platform, cleaned)) return answer(DESKTOP_PIN_OK);
  await recordWrongCode(db as never, "desktop-pin", ip);
  return answer(DESKTOP_PIN_NO);
}

export const Route = createFileRoute("/api/public/player-install-pin")({
  server: { handlers: { GET: ({ request }) => check(request), POST: ({ request }) => check(request) } },
});
