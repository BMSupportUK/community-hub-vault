import { isPlayerPin, playerPinHash, playerPinPage } from "./player-install-pin";

type PinTransfer = { id: string; token: string; pin_hash?: string | null; pin_verified_at?: string | null };

const page = (token: string, state: "ask" | "wrong" | "locked", status = 200) => new Response(playerPinPage(token, state), {
  status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
});

/**
 * PIN lock for a personal BM Player download. Returns null when the file may be served;
 * otherwise the response to send instead. Transfers without a PIN (staff-made links, older codes) pass.
 */
export async function playerPinGate(db: any, transfer: PinTransfer, pin: string | null, method: string): Promise<Response | null> {
  if (!transfer.pin_hash || transfer.pin_verified_at) return null;
  if (method === "HEAD") return new Response(null, { status: 403, headers: { "cache-control": "no-store" } });
  if (!isPlayerPin(pin)) return page(transfer.token, "ask");
  const { data, error } = await db.rpc("verify_app_transfer_pin", { _transfer_id: transfer.id, _pin_hash: await playerPinHash(transfer.token, pin) });
  if (error) return new Response("Please try again.", { status: 503, headers: { "cache-control": "no-store" } });
  if (data === "ok" || data === "none") return null;
  return data === "locked" ? page(transfer.token, "locked", 403) : page(transfer.token, "wrong", 403);
}
