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

export const postponeGuideFixture = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    id: z.string().uuid(),
    fixturePath: z.string().regex(/^[0-9a-f-]{36}\/\d+\.(?:png|jpg|webp)$/i),
  }).strict().parse(d))
  .handler(async ({ data, context }) => {
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (roleError || !(roles ?? []).some((r) => r.role === "admin")) throw new Error("Admin access required");

    const { data: guide, error: guideError } = await context.supabase
      .from("sports_blogs")
      .select("title,fixture_cards")
      .eq("id", data.id)
      .maybeSingle();
    if (guideError || !guide) throw new Error("Guide not available");
    if (!isFixturePictureGuide(guide.title)) throw new Error("Fixture cards are not available here");
    const card = fixtureCards(guide.fixture_cards).find((candidate) => candidate.path === data.fixturePath);
    if (!card) throw new Error("Fixture not found");

    const { error: saveError } = await context.supabase
      .from("sports_fixture_postponements")
      .insert({
        blog_id: data.id,
        fixture_path: card.path,
        fixture_title: card.title,
        postponed_by: context.userId,
      });
    if (saveError && saveError.code !== "23505") throw new Error("Could not postpone fixture");
    return { postponed: true, fixturePath: card.path };
  });
