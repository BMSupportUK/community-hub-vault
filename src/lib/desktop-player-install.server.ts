import { DESKTOP_PIN_TTL_MS, desktopPinHash, makeDesktopPin, type InstallPinPlatform } from "./desktop-player-install";

const TABLE = "player_desktop_install_pins";

/** A fresh 24-hour website PIN for this customer's Windows or Mac install; their previous one for that platform is replaced. */
export async function issueDesktopInstallPin(db: any, userId: string, platform: InstallPinPlatform, now = Date.now(), replaceExisting = true) {
  if (replaceExisting) await db.from(TABLE).delete().eq("user_id", userId).eq("platform", platform);
  const expiresAt = new Date(now + DESKTOP_PIN_TTL_MS).toISOString();
  for (let attempt = 0; attempt < 6; attempt++) {
    const pin = makeDesktopPin();
    const { data, error } = await db.from(TABLE)
      .insert({ user_id: userId, platform, pin_hash: await desktopPinHash(platform, pin), expires_at: expiresAt }).select("id").single();
    if (!error && data?.id) return { id: String(data.id), pin, expiresAt };
    if (!`${error?.message ?? ""}`.toLowerCase().includes("duplicate")) break;
  }
  throw new Error("Couldn't make your PIN. Please try again.");
}

export async function desktopInstallStatus(db: any, userId: string, id: string) {
  const { data } = await db.from(TABLE).select("download_started_at, verified_at").eq("id", id).eq("user_id", userId).maybeSingle();
  return { downloaded: Boolean(data?.download_started_at), pinAccepted: Boolean(data?.verified_at) };
}

/** The guide's own download link carries its PIN row id, so the guide can move on when the download starts. Never blocks a download. */
export async function markDesktopDownload(db: any, id: string | null, platform: InstallPinPlatform, now = Date.now()): Promise<void> {
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return;
  try {
    await db.from(TABLE).update({ download_started_at: new Date(now).toISOString() })
      .eq("id", id).eq("platform", platform).is("download_started_at", null);
  } catch { /* display only */ }
}

/** True only for a live PIN made for this platform; marks it accepted so the guide moves on. Reusable until it expires (reinstalls). */
export async function verifyDesktopInstallPin(db: any, platform: InstallPinPlatform, pin: string, now = Date.now()): Promise<boolean> {
  const nowIso = new Date(now).toISOString();
  const { data } = await db.from(TABLE).select("id, verified_at")
    .eq("pin_hash", await desktopPinHash(platform, pin)).eq("platform", platform).gt("expires_at", nowIso).maybeSingle();
  if (!data?.id) return false;
  if (!data.verified_at) await db.from(TABLE).update({ verified_at: nowIso }).eq("id", data.id);
  return true;
}
