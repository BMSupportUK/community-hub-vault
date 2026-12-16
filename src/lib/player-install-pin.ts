/** Website PIN for a customer's personal BM Player download code: no PIN, no file. Pure helpers. */
export const PLAYER_PIN_LENGTH = 4;
export const PLAYER_PIN_MAX_TRIES = 5;

export function makePlayerPin(): string {
  const bytes = crypto.getRandomValues(new Uint32Array(PLAYER_PIN_LENGTH));
  let out = "";
  for (let i = 0; i < PLAYER_PIN_LENGTH; i++) out += String((bytes[i] ?? 0) % 10);
  return out;
}

export function isPlayerPin(value: string | null | undefined): value is string {
  return typeof value === "string" && /^\d{4}$/.test(value);
}

/** Only the hash is stored; the download code salts it so equal PINs never share a hash. */
export async function playerPinHash(token: string, pin: string): Promise<string> {
  const data = new TextEncoder().encode(`bm-player-pin:${token}:${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * BM Support File Manager has no PIN screen, so the customer types the 7-digit code with the PIN straight after it.
 * A separate ?pin= (the Device's PIN screen) wins when present.
 */
export function splitCodeAndPin(raw: string, queryPin?: string | null): { token: string; pin: string | null } {
  const cleaned = (queryPin ?? "").replace(/\D/g, "");
  if (isPlayerPin(cleaned)) return { token: raw, pin: cleaned };
  if (/^\d{11}$/.test(raw)) return { token: raw.slice(0, 7), pin: raw.slice(7) };
  return { token: raw, pin: null };
}

/** What the File Manager customer types: code then PIN, no space. */
export function playerCodeWithPin(token: string, pin: string): string {
  return `${token}${pin}`;
}

export type PlayerPinState = { required: boolean; accepted: boolean; locked: boolean };

export function playerPinState(row: { pinRequired?: boolean; pinVerified?: boolean; pinAttempts?: number } | null | undefined): PlayerPinState {
  if (!row || !row.pinRequired) return { required: false, accepted: !!row && !row.pinRequired, locked: false };
  const accepted = row.pinVerified === true;
  return { required: true, accepted, locked: !accepted && (row.pinAttempts ?? 0) >= PLAYER_PIN_MAX_TRIES };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The screen the Device shows before the download. No scripts: it must work in Downloader's browser with a remote. */
export function playerPinPage(token: string, state: "ask" | "wrong" | "locked"): string {
  const head = "<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>BM Support — enter your website PIN</title>"
    + "<body style='font-family:sans-serif;background:#121826;color:#f4f6fb;text-align:center;padding:40px 20px'>";
  if (state === "locked") {
    return `${head}<h1>Too many wrong PINs</h1><p style='font-size:22px'>On the BM Support website, press <b>Make a new PIN</b> in the install guide, then type this address again.</p>`;
  }
  return `${head}<h1>Enter your website PIN</h1>`
    + (state === "wrong" ? "<p style='font-size:22px;color:#ff8a8a'><b>That PIN is not right.</b> Check the four digits on the BM Support website and try again.</p>" : "<p style='font-size:22px'>Type the four-digit PIN shown in the install guide on the BM Support website. BM Player downloads as soon as it is correct.</p>")
    + `<form method=get action='/api/public/a/${esc(token)}'>`
    + "<input name=pin inputmode=numeric pattern='[0-9]{4}' maxlength=4 required autofocus autocomplete=off aria-label='Website PIN' style='font-size:48px;width:6em;text-align:center;letter-spacing:.3em;padding:12px;border-radius:12px;border:3px solid #f59e0b;background:#fff;color:#121826'>"
    + "<br><br><button type=submit style='font-size:28px;padding:14px 40px;border-radius:12px;border:0;background:#f59e0b;color:#121826;font-weight:bold'>Download BM Player</button></form>";
}
