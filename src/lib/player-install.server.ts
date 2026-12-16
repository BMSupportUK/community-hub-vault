import { TRANSFER_TTL_MS } from "./app-transfer";
import { PLAYER_INSTALL_APP_NAME, playerOpenedAfterDownload } from "./player-install";

function makeToken(len = 7) {
  const bytes = crypto.getRandomValues(new Uint32Array(len));
  let out = "";
  for (let i = 0; i < len; i++) out += String((bytes[i] ?? 0) % 10);
  return out;
}

/** A fresh 24-hour personal download code for the current BM Player; the previous one for this customer is replaced. No download PIN: BM Player asks for the website PIN itself on its first opening. */
export async function issuePlayerInstallTransfer(db: any, userId: string, now = Date.now()) {
  const { data: build } = await db.from("app_builds").select("id, version_name")
    .eq("app_name", PLAYER_INSTALL_APP_NAME).eq("is_current", true).eq("is_available", true)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!build) throw new Error("BM Player isn't available to download right now.");
  await db.from("app_transfers").delete().eq("user_id", userId).eq("build_id", build.id).like("token", "_______");
  const expiresAt = new Date(now + TRANSFER_TTL_MS).toISOString();
  for (let attempt = 0; attempt < 5; attempt++) {
    const token = makeToken();
    const { data, error } = await db.from("app_transfers")
      .insert({ user_id: userId, build_id: build.id, token, expires_at: expiresAt }).select("id").single();
    if (!error && data?.id) return { transferId: String(data.id), token, expiresAt, version: (build.version_name as string | null) ?? null };
    if (!`${error?.message ?? ""}`.toLowerCase().includes("duplicate")) break;
  }
  throw new Error("Couldn't make your download code. Please try again.");
}

/** Has a new BM Player opened on the connection that used this customer's own download code? */
export async function playerInstallOpened(db: any, userId: string, transferId: string): Promise<boolean> {
  const { data: t } = await db.from("app_transfers").select("last_download_ip, last_download_started_at")
    .eq("id", transferId).eq("user_id", userId).maybeSingle();
  if (!t?.last_download_ip || !t.last_download_started_at) return false;
  const { data: rows } = await db.from("player_devices").select("last_ip, created_at, platform")
    .gte("created_at", t.last_download_started_at).order("created_at", { ascending: false }).limit(200);
  return playerOpenedAfterDownload(
    { ip: t.last_download_ip as string, startedAt: t.last_download_started_at as string },
    ((rows ?? []) as { last_ip: string | null; created_at: string; platform: string }[]).map((r) => ({ ip: r.last_ip, createdAt: r.created_at, platform: r.platform })),
  );
}
