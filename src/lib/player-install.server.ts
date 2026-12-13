import { TRANSFER_TTL_MS } from "./app-transfer";
import { PLAYER_INSTALL_APP_NAME } from "./player-install";

function makeToken(len = 7) {
  const bytes = crypto.getRandomValues(new Uint32Array(len));
  let out = "";
  for (let i = 0; i < len; i++) out += String((bytes[i] ?? 0) % 10);
  return out;
}

/** A fresh 24-hour personal download code for the current BM Player; the previous one for this customer is replaced. */
export async function issuePlayerInstallTransfer(db: any, userId: string, now = Date.now()) {
  const { data: build } = await db.from("app_builds").select("id, version_name")
    .eq("app_name", PLAYER_INSTALL_APP_NAME).eq("is_current", true).eq("is_available", true)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!build) throw new Error("BM Player isn't available to download right now.");
  await db.from("app_transfers").delete().eq("user_id", userId).eq("build_id", build.id);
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
