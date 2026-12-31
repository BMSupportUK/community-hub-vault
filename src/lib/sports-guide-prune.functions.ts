import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { GUIDE_STALE_HOURS, pruneStaleSportsListingHtml } from "./sports-listing-format";
import { fixtureCards, liveFixtureCards } from "./premier-league-fixture-cards";
import { removeUnusedFixtureCards } from "./sports-guide-files.server";
import { pruneExpiredGuideEvents } from "./prune-expired-guide-events";

// Sweep at most this often, however many people open the guides page.
const SWEEP_INTERVAL_MS = 5 * 60 * 1000;
let lastSweepAt = 0;

/**
 * Clears guide entries 10 hours after their start time so yesterday's
 * listings disappear on their own, with no editor tidying up by hand.
 */
export const pruneStaleSportsGuides = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async () => {
  const now = Date.now();
  if (now - lastSweepAt < SWEEP_INTERVAL_MS) return { cleared: 0, skipped: true };
  lastSweepAt = now;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("sports_blogs")
    .select("id, body, updated_at, created_at, fixture_cards");
  if (error || !data) return { cleared: 0, skipped: false };

  let cleared = 0;
  for (const row of data as { id: string; body: string | null; updated_at: string | null; created_at: string | null; fixture_cards: unknown }[]) {
    // Finished fixtures lose their saved picture as well as their listing.
    const saved = fixtureCards(row.fixture_cards);
    const live = liveFixtureCards(row.fixture_cards, now, GUIDE_STALE_HOURS);
    if (live.length < saved.length) {
      await supabaseAdmin.rpc("prune_sports_blog_fixture_cards", { _id: row.id, _cards: live, _expected: row.fixture_cards as never });
    }
    if (!row.body) continue;
    const stamp = row.updated_at ?? row.created_at;
    const fallback = stamp ? Date.parse(stamp) : null;
    let next = pruneStaleSportsListingHtml(row.body, now, Number.isFinite(fallback) ? fallback : null);
    // The strict rebuild skips bodies that don't exactly match its own format
    // (e.g. "&" titles, stacked channels), leaving old events searchable.
    // Fall back to the line-based pruner, which keeps all other text intact.
    if (next === null && row.body && !/data-link-preview|<img|<iframe|<video|<table/i.test(row.body)) {
      const alt = pruneExpiredGuideEvents(row.body, now);
      if (alt !== row.body) next = alt;
    }
    if (next === null) continue;
    // Auto-clear is housekeeping, not an edit — keep updated_at so the guide
    // doesn't suddenly reappear as unread.
    const { data: pruned, error: upErr } = await supabaseAdmin.rpc("prune_sports_blog_body", {
      _id: row.id,
      _body: next,
      _expected_body: row.body,
    });
    if (!upErr && pruned) cleared += 1;
  }
  // Pictures nothing uses any more (finished, replaced or from a deleted guide) leave storage.
  const pictures = await removeUnusedFixtureCards(supabaseAdmin);
  return { cleared, skipped: false, pictures };
});
