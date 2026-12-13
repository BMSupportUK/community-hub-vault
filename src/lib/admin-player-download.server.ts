import { TRANSFER_TTL_MS } from "./app-transfer";
import { encryptPin } from "./enabler-pin-crypto.server";

/** Caller must pass the existing Installer codes authorization gate first. Each customer keeps their own transfer. */
export async function issueAdminPlayerDownload(db: any, userId: string, name: string, device: "amazon" | "android", secret: string, now = Date.now()) {
  const { data: build, error: buildError } = await db.from("app_builds").select("id")
    .eq("package_name", "uk.bmsupport.player").eq("is_current", true).eq("is_available", true)
    .not("file_path", "is", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (buildError || !build) throw new Error("BM Player isn't available to download right now.");
  const expiresAt = new Date(now + TRANSFER_TTL_MS).toISOString();
  const { data: issue, error } = await db.from("admin_enabler_issues")
    .insert({ name, device, purpose: "install", issued_by: userId, expires_at: expiresAt }).select("id").single();
  if (error || !issue) throw new Error("Couldn't save the download link. Try again.");
  let transferId: string | null = null;
  try {
    for (let attempt = 0; attempt < 8; attempt++) {
      // Longer capability than the interactive guide; no customer account or identity is embedded in the URL.
      const token = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
      const { data: transfer, error: transferError } = await db.from("app_transfers")
        .insert({ user_id: userId, build_id: build.id, token, expires_at: expiresAt }).select("id").single();
      if (transferError) { if (transferError.code === "23505") continue; throw new Error("Couldn't create the download. Try again."); }
      if (!transfer?.id) throw new Error("Couldn't create the download. Try again.");
      transferId = transfer.id;
      const display = { kind: "player" as const, transferId, pin: "", code: token, pinExpiresAt: expiresAt,
        downloaderUrl: `https://bmsupport.uk/a/${token}`, downloaderExpiresAt: expiresAt };
      const { error: saveError } = await db.from("admin_enabler_issues")
        .update({ display_encrypted: await encryptPin(JSON.stringify(display), secret) }).eq("id", issue.id);
      if (saveError) throw new Error("Couldn't save the download link. Try again.");
      return { id: issue.id, ...display, expiresAt };
    }
    throw new Error("Couldn't create the download. Try again.");
  } catch (error) {
    if (transferId) await db.from("app_transfers").delete().eq("id", transferId).eq("user_id", userId);
    await db.from("admin_enabler_issues").delete().eq("id", issue.id);
    throw error;
  }
}
