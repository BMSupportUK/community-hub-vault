import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "sports-fixture-cards";

/**
 * Deletes stored fixture pictures that no guide and no waiting import uses.
 * The database decides what is unused, so a picture another guide still shows
 * is never removed. `only` limits the check to one guide's pictures.
 */
export async function removeUnusedFixtureCards(
  // The generated Database type is not needed here; rpc/storage are untyped calls.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  admin: SupabaseClient<any, any, any>,
  options: { only?: string[]; minAge?: string } = {},
): Promise<number> {
  if (options.only && !options.only.length) return 0;
  const { data, error } = await admin.rpc("unused_sports_fixture_card_paths", {
    _only: options.only ?? null,
    _min_age: options.minAge ?? "1 hour",
  });
  if (error || !Array.isArray(data) || !data.length) return 0;
  const paths = (data as unknown[]).filter((p): p is string => typeof p === "string");
  if (!paths.length) return 0;
  const { error: removeError } = await admin.storage.from(BUCKET).remove(paths);
  return removeError ? 0 : paths.length;
}
