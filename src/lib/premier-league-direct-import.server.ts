import { z } from "zod";
import { FixtureAttachment, fixtureCards, mergeFixtureCards } from "./premier-league-fixture-cards";
import { mergeSportsListingBlocks, plainListingToHtml, parseSportsListingBlock } from "./sports-listing-format";
import { assertStableSportsListing } from "./public-guide-safety";

export const premierLeagueTvTitle = "English Premier League TV Channels";
export const directFixtureInput = z.object({ id: z.string().uuid(), date: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/).or(z.literal("")), attempt: z.string().uuid().optional() });

export async function loadDirectFixturePost(input: unknown) {
  const data = directFixtureInput.parse(input);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: item, error } = await supabaseAdmin.from("discord_import_queue").select("parsed_event,status,created_at").eq("id", data.id).maybeSingle();
  if (error || !item) throw new Error("Fixture post not found.");
  const parsed = (item.parsed_event ?? {}) as Record<string, unknown>;
  return { ...data, parsed, received: String(item.created_at ?? ""), attachments: item.status === "pending" ? z.array(FixtureAttachment).min(1).max(10).parse(parsed.fixture_attachments).map((a, index) => ({ ...a, index })) : [] };
}

/** Trusted callers only: the signed Discord handler or a staff-checked action. */
export async function publishDirectFixturePost(id: string, raw: string, cards: unknown) {
  const pictures = fixtureCards(cards);
  if (!pictures.length) return { imported: 0 };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: item, error: itemError } = await supabaseAdmin.from("discord_import_queue").select("status").eq("id", id).maybeSingle();
    if (itemError || !item) throw new Error("Fixture post not found.");
    if (item.status !== "pending") return { imported: 0 };
    const { data: guide, error } = await supabaseAdmin.from("sports_blogs").select("id,title,body,fixture_cards,updated_at").eq("title", premierLeagueTvTitle).maybeSingle();
    if (error || !guide) throw new Error("The English Premier League TV Channels guide could not be found uniquely.");
    const merged = mergeSportsListingBlocks(String(guide.body ?? ""), plainListingToHtml(raw), { sourceZone: "gmt", guideTitle: guide.title });
    if (!merged) throw new Error("Fixture details could not be merged safely.");
    const body = plainListingToHtml(merged);
    assertStableSportsListing(parseSportsListingBlock(merged), body);
    let update = supabaseAdmin.from("sports_blogs").update({ body, fixture_cards: mergeFixtureCards(guide.fixture_cards, pictures), updated_at: new Date().toISOString() }).eq("id", guide.id);
    update = guide.updated_at === null ? update.is("updated_at", null) : update.eq("updated_at", guide.updated_at);
    const { data: saved, error: saveError } = await update.select("id");
    if (saveError) throw new Error("The fixture card could not be sent to the Premier League guide.");
    if (!saved?.length) continue;
    const { error: queueError } = await supabaseAdmin.from("discord_import_queue").update({ status: "imported", raw_text: raw, resolved_at: new Date().toISOString() }).eq("id", id).eq("status", "pending");
    if (queueError) throw new Error("The fixture was saved but its queue status needs updating.");
    return { imported: pictures.length };
  }
  throw new Error("The guide changed during import. This fixture remains in the queue.");
}

export async function holdDirectFixturePost(id: string, reason: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: row } = await supabaseAdmin.from("discord_import_queue").select("parsed_event").eq("id", id).eq("status", "pending").maybeSingle();
  if (!row) return;
  const { error } = await supabaseAdmin.from("discord_import_queue").update({ parsed_event: { ...((row.parsed_event ?? {}) as Record<string, unknown>), auto_hold_reason: reason } }).eq("id", id).eq("status", "pending");
  if (error) throw new Error("Could not save the fixture import notice.");
}

const FIXTURE_WORKFLOW_ID = "football-fixture-cards";
const START_ATTEMPTS = 3;
const START_TIMEOUT_MS = 5000;

export function directFixtureRunKey(input: z.infer<typeof directFixtureInput>) {
  return input.attempt ? `epl-retry:${input.attempt}` : `epl:${input.id}:${input.date || "post"}`;
}

export async function startDirectFixturePost(id: string, date = "", attempt?: string) {
  const input = directFixtureInput.parse({ id, date, ...(attempt ? { attempt } : {}) });
  if (input.attempt) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin.from("discord_import_queue").select("parsed_event,status").eq("id", id).maybeSingle();
    if (error || !row || row.status !== "pending") throw new Error("This post is no longer pending.");
    const { error: saveError } = await supabaseAdmin.from("discord_import_queue").update({ parsed_event: { ...((row.parsed_event ?? {}) as Record<string, unknown>), fixture_start_attempt: input.attempt } }).eq("id", id).eq("status", "pending");
    if (saveError) throw new Error("The fixture send attempt could not be saved.");
  }
  const { startRun } = await import("@lovable.dev/workflows-sdk");
  // Started by id so the request never loads the picture-reading code, and each
  // attempt is cut off and repeated with the same key so a stalled call cannot
  // leave the Discord reply waiting; the key keeps repeats from starting twice.
  let last: unknown;
  for (let tryNo = 1; tryNo <= START_ATTEMPTS; tryNo++) {
    const began = Date.now();
    try {
      const run = await startRun(FIXTURE_WORKFLOW_ID, input, { idempotencyKey: directFixtureRunKey(input), signal: AbortSignal.timeout(START_TIMEOUT_MS) });
      console.log(`[fixture start] ${input.id} started on try ${tryNo} in ${Date.now() - began}ms`);
      return run;
    } catch (error) {
      last = error;
      console.error(`[fixture start] ${input.id} try ${tryNo} failed after ${Date.now() - began}ms:`, error instanceof Error ? `${error.name}: ${error.message}` : error);
      if (error && typeof error === "object" && (error as { retryable?: boolean }).retryable === false) break;
    }
  }
  throw last instanceof Error ? last : new Error("The fixture import could not be started.");
}