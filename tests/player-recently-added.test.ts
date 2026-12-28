import { describe, expect, it } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { seriesFirstSeenRows } from "../src/lib/player-recently-added.server";

describe("player recently added series", () => {
  it("seeds the 50 highest catalogue IDs once and never promotes episode changes", async () => {
    const db = new PGlite();
    await db.exec("CREATE ROLE service_role");
    await db.exec(readFileSync(new URL("../drizzle/migrations/0442_player_series_first_seen.sql", import.meta.url), "utf8"));
    const first = "2026-12-28T12:00:00.000Z";
    const later = "2026-12-28T13:00:00.000Z";
    const catalogue = Array.from({ length: 60 }, (_, index) => ({ series_id: index + 1, name: `Series ${index + 1}`, last_modified: 100 }));
    const baseline = seriesFirstSeenRows(catalogue, true, first);
    expect(baseline.filter((row) => row.first_seen_at !== null)).toHaveLength(50);
    expect(baseline.find((row) => row.series_id === "10")?.first_seen_at).toBeNull();
    expect(baseline.find((row) => row.series_id === "11")?.first_seen_at).not.toBeNull();
    const newest = baseline.find((row) => row.series_id === "60")?.first_seen_at;
    const previous = baseline.find((row) => row.series_id === "59")?.first_seen_at;
    expect(newest && previous ? Date.parse(newest) > Date.parse(previous) : false).toBe(true);
    for (const row of baseline) {
      await db.query("INSERT INTO player_series_first_seen (series_id, first_seen_at) VALUES ($1, $2) ON CONFLICT (series_id) DO NOTHING", [row.series_id, row.first_seen_at]);
    }
    await db.query("UPDATE player_series_catalog_state SET baseline_at = $1 WHERE id = 1", [first]);

    const changed = seriesFirstSeenRows([
      { series_id: 10, name: "Existing", last_modified: 999999 },
      { series_id: 60, name: "Seeded", last_modified: 999999 },
      { series_id: 61, name: "Genuinely new", last_modified: 999999 },
    ], false, later);
    for (const row of changed) {
      await db.query("INSERT INTO player_series_first_seen (series_id, first_seen_at) VALUES ($1, $2) ON CONFLICT (series_id) DO NOTHING", [row.series_id, row.first_seen_at]);
    }

    const result = await db.query<{ series_id: string; first_seen_at: string | null }>("SELECT series_id, first_seen_at::text AS first_seen_at FROM player_series_first_seen WHERE series_id IN ('10', '60', '61') ORDER BY series_id::numeric");
    expect(result.rows.map((row) => row.series_id)).toEqual(["10", "60", "61"]);
    expect(result.rows[0]?.first_seen_at).toBeNull();
    expect(result.rows[1]?.first_seen_at ? Date.parse(result.rows[1].first_seen_at) : 0).toBe(Date.parse(newest ?? ""));
    expect(result.rows[2]?.first_seen_at ? Date.parse(result.rows[2].first_seen_at) : 0).toBe(Date.parse(later));
    await db.close();
  });

  it("deduplicates IDs and rejects missing or non-numeric provider IDs", () => {
    expect(seriesFirstSeenRows([
      { series_id: 42 }, { series_id: "42" }, { series_id: "not-an-id" }, { name: "Missing" },
    ], false, "2026-12-28T12:00:00.000Z")).toEqual([
      { series_id: "42", first_seen_at: "2026-12-28T12:00:00.000Z" },
    ]);
  });
});
