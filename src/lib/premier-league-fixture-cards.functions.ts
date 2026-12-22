import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fixtureCards } from "./premier-league-fixture-cards";

import { isFixturePictureGuide } from "./football-fixture-target";

export const readPremierLeaguePictures = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), date: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/).or(z.literal("")), attempt: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: roles, error: roleError } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
    if (roleError || !(roles ?? []).some((r) => ["admin", "management", "staff", "moderator"].includes(r.role))) throw new Error("Staff only");
    const { startDirectFixturePost } = await import("./premier-league-direct-import.server");
    await startDirectFixturePost(data.id, data.date, data.attempt);
    return { started: true };
  });

export const getGuideFixturePictures = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    // The existing guide's RLS is authoritative: no anonymous/public picture access.
    const { data: guide, error } = await context.supabase.from("sports_blogs").select("title,fixture_cards").eq("id", data.id).maybeSingle();
    if (error || !guide) throw new Error("Guide not available");
    if (!isFixturePictureGuide(guide.title)) return { pictures: [] };
    const cards = fixtureCards(guide.fixture_cards);
    if (!cards.length) return { pictures: [] };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: urls, error: signError } = await supabaseAdmin.storage.from("sports-fixture-cards").createSignedUrls(cards.map((c) => c.path), 3600);
    if (signError) throw new Error("Pictures could not be loaded. Text listings remain available.");
    return { pictures: cards.flatMap((c) => {
      const url = urls?.find((u) => u.path === c.path)?.signedUrl;
      return url ? [{ ...c, url }] : [];
    }) };
  });
