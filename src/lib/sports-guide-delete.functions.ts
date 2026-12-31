import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fixtureCards } from "./premier-league-fixture-cards";
import { removeUnusedFixtureCards } from "./sports-guide-files.server";

/** Deletes a sports guide and the fixture pictures only that guide used. */
export const deleteSportsGuide = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    // The guide's own access rules decide who may delete it.
    const { data: removed, error } = await context.supabase
      .from("sports_blogs")
      .delete()
      .eq("id", data.id)
      .select("id, fixture_cards");
    if (error) throw new Error(error.message);
    const row = removed?.[0];
    if (!row) throw new Error("This guide could not be deleted.");
    const paths = fixtureCards(row.fixture_cards).map((c) => c.path);
    let pictures = 0;
    if (paths.length) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      pictures = await removeUnusedFixtureCards(supabaseAdmin, { only: paths, minAge: "0 seconds" });
    }
    return { deleted: true as const, pictures };
  });
