import { prepareRugbyPassImport } from "./rugby-pass-import";
import { mergeSportsListingBlocks, plainListingToHtml, parseSportsListingBlock } from "./sports-listing-format";
import { assertStableSportsListing } from "./public-guide-safety";

/** Called only from the signed Discord intake through its registered workflow. */
export async function publishRugbyPassPost(id: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: post, error: postError } = await supabaseAdmin.from("discord_import_queue").select("status,raw_text,created_at,parsed_event").eq("id", id).maybeSingle();
  if (postError || !post) throw new Error("Rugby Pass post not found.");
  if (post.status !== "pending") return { imported: 0, needsReview: false };
  let prepared: ReturnType<typeof prepareRugbyPassImport>;
  try { prepared = prepareRugbyPassImport(String(post.raw_text ?? ""), String(post.created_at)); }
  catch (error) {
    const reason = error instanceof Error ? error.message : "The Rugby Pass listing needs review.";
    const { error: holdError } = await supabaseAdmin.from("discord_import_queue").update({ parsed_event: { ...(post.parsed_event as Record<string, unknown> ?? {}), auto_hold_reason: reason } }).eq("id", id).eq("status", "pending");
    if (holdError) throw new Error("Could not save the Rugby Pass import issue.");
    return { imported: 0, needsReview: true };
  }
  const { data: guides, error } = await supabaseAdmin.from("sports_blogs").select("id,title,body,updated_at").eq("title", "Rugby Pass").limit(2);
  const guide = guides?.length === 1 ? guides[0] : null;
  if (error || !guide) throw new Error("The Rugby Pass guide could not be found uniquely.");
  const merged = mergeSportsListingBlocks(String(guide.body ?? ""), prepared.raw, { sourceZone: "gmt", guideTitle: "Rugby Pass" });
  if (!merged) throw new Error("The Rugby Pass listing could not be merged safely.");
  const body = plainListingToHtml(merged);
  assertStableSportsListing(parseSportsListingBlock(merged), body);
  let update = supabaseAdmin.from("sports_blogs").update({ body, updated_at: new Date().toISOString() }).eq("id", guide.id);
  update = guide.updated_at === null ? update.is("updated_at", null) : update.eq("updated_at", guide.updated_at);
  const { data: saved, error: saveError } = await update.select("id");
  if (saveError || !saved?.length) throw new Error("The Rugby Pass guide changed or could not be saved. Please retry.");
  const { error: queueError } = await supabaseAdmin.from("discord_import_queue").update({ status: "imported", resolved_at: new Date().toISOString() }).eq("id", id).eq("status", "pending");
  if (queueError) throw new Error("The listing was saved but its queue status needs updating. Retrying will not duplicate matches.");
  return { imported: prepared.count, needsReview: false };
}

export async function startRugbyPassPost(id: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: post, error } = await supabaseAdmin.from("discord_import_queue").select("raw_text").eq("id", id).maybeSingle();
  if (error || !post) throw new Error("Rugby Pass post not found.");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(post.raw_text ?? "")));
  const revision = Array.from(new Uint8Array(digest)).slice(0, 8).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const { startRun } = await import("@lovable.dev/workflows-sdk");
  const { rugbyPassImport } = await import("./workflows/rugby-pass-import");
  return startRun(rugbyPassImport, { id }, { idempotencyKey: `rugby:${id}:${revision}` });
}