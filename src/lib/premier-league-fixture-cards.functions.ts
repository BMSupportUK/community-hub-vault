import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fixtureCards, isPremierLeagueGuide } from "./premier-league-fixture-cards";

export const readPremierLeaguePictures = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), date: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/).or(z.literal("")) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: roles, error: roleError } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
    if (roleError || !(roles ?? []).some((r) => ["admin", "management", "staff", "moderator"].includes(r.role))) throw new Error("Staff only");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: item, error } = await supabaseAdmin.from("discord_import_queue").select("parsed_event,status").eq("id", data.id).maybeSingle();
    if (error || !item || item.status !== "pending") throw new Error("This post is no longer pending.");
    const parsed = (item.parsed_event ?? {}) as Record<string, unknown>;
    const { readQueuedFixturePictures } = await import("./premier-league-fixture-cards.server");
    const result = await readQueuedFixturePictures(data.id, parsed, data.date);
    const { data: saved, error: saveError } = await supabaseAdmin.from("discord_import_queue").update({
      raw_text: result.raw,
      parsed_event: { ...parsed, raw: result.raw, fixture_cards: result.cards },
    }).eq("id", data.id).eq("status", "pending").select("id");
    if (saveError || saved?.length !== 1) throw new Error("The post changed while pictures were being read. Refresh your queue.");
    return { raw: result.raw, count: result.cards.length };
  });

export const getGuideFixturePictures = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    // The existing guide's RLS is authoritative: no anonymous/public picture access.
    const { data: guide, error } = await context.supabase.from("sports_blogs").select("title,fixture_cards").eq("id", data.id).maybeSingle();
    if (error || !guide) throw new Error("Guide not available");
    if (!isPremierLeagueGuide(guide.title)) return { pictures: [] };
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
