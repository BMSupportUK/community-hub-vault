import { playlistWatchRead } from "./playlist-source.server";

export type RecentSeries = { id: string; added: number };
export type SeriesFirstSeenRow = { series_id: string; first_seen_at: string | null };

const REFRESH_MS = 15 * 60_000;
const CLAIM_STALE_MS = 2 * 60_000;
const BATCH_SIZE = 500;

type Db = { from: (table: string) => any };

const INITIAL_SERIES_LIMIT = 50;
const INITIAL_SERIES_STEP_MS = 1000;

function compareSeriesIds(a: string, b: string): number {
  const left = BigInt(a);
  const right = BigInt(b);
  return left < right ? -1 : left > right ? 1 : 0;
}

/**
 * Build the insert payload for a catalogue read. The provider's last_modified is deliberately ignored.
 * A first baseline seeds the 50 highest catalogue IDs so Recently Added is useful immediately;
 * their staggered first-seen times only preserve that catalogue order in the players.
 */
export function seriesFirstSeenRows(rows: Array<Record<string, unknown>>, baseline: boolean, now: string): SeriesFirstSeenRow[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const row of rows) {
    const id = String(row["series_id"] ?? "").trim();
    if (!/^\d{1,20}$/.test(id) || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  const seeded = new Map<string, string>();
  if (baseline) {
    const newest = [...ids].sort(compareSeriesIds).slice(-INITIAL_SERIES_LIMIT);
    const nowMs = Date.parse(now);
    newest.forEach((id, index) => {
      seeded.set(id, new Date(nowMs - (newest.length - 1 - index) * INITIAL_SERIES_STEP_MS).toISOString());
    });
  }
  return ids.map((id) => ({ series_id: id, first_seen_at: baseline ? seeded.get(id) ?? null : now }));
}

async function refreshSeriesCatalog(db: Db, baselineAt: string | null) {
  const now = new Date().toISOString();
  try {
    const rows = await playlistWatchRead("get_series");
    if (!Array.isArray(rows)) throw new Error("Catalogue unavailable");
    const payload = seriesFirstSeenRows(rows, !baselineAt, now);
    for (let i = 0; i < payload.length; i += BATCH_SIZE) {
      const { error } = await db.from("player_series_first_seen").upsert(payload.slice(i, i + BATCH_SIZE), { onConflict: "series_id", ignoreDuplicates: true });
      if (error) throw error;
    }
    const { error } = await db.from("player_series_catalog_state").update({
      baseline_at: baselineAt ?? now,
      refreshed_at: now,
      refresh_started_at: new Date(0).toISOString(),
      refresh_error: null,
    }).eq("id", 1);
    if (error) throw error;
  } catch {
    await db.from("player_series_catalog_state").update({ refresh_started_at: new Date(0).toISOString(), refresh_error: "Catalogue refresh failed" }).eq("id", 1);
  }
}

/** Return genuinely new series only. Existing rows are never promoted by episode or metadata changes. */
export async function recentSeries(): Promise<RecentSeries[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as unknown as Db;
  const { data: state, error: stateError } = await db.from("player_series_catalog_state").select("baseline_at, refreshed_at").eq("id", 1).maybeSingle();
  if (stateError || !state) return [];
  const refreshedAt = state.refreshed_at ? Date.parse(state.refreshed_at) : 0;
  if (!Number.isFinite(refreshedAt) || Date.now() - refreshedAt >= REFRESH_MS) {
    const staleBefore = new Date(Date.now() - CLAIM_STALE_MS).toISOString();
    const { data: claim } = await db.from("player_series_catalog_state").update({ refresh_started_at: new Date().toISOString(), refresh_error: null })
      .eq("id", 1).lt("refresh_started_at", staleBefore).select("baseline_at").maybeSingle();
    if (claim) await refreshSeriesCatalog(db, claim.baseline_at ?? null);
  }
  const { data, error } = await db.from("player_series_first_seen").select("series_id, first_seen_at")
    .not("first_seen_at", "is", null).order("first_seen_at", { ascending: false }).order("series_id", { ascending: false }).limit(50);
  if (error) return [];
  return (data ?? []).flatMap((row: { series_id: string; first_seen_at: string | null }) => {
    const added = row.first_seen_at ? Math.floor(Date.parse(row.first_seen_at) / 1000) : 0;
    return added > 0 && Number.isFinite(added) ? [{ id: String(row.series_id), added }] : [];
  });
}
