import { fixtureCards, mergeFixtureCards, type FixtureCardData } from "./premier-league-fixture-cards";
import { fixtureGuideNames, fixtureGuideTitles, type FixtureGuideTitle } from "./football-fixture-target";
import { mergeSportsListingBlocks, plainListingToHtml, parseSportsListingBlock } from "./sports-listing-format";
import { assertStableSportsListing } from "./public-guide-safety";

export async function publishTargetFixturePost(id: string, raw: string, cards: unknown, guideTitle: FixtureGuideTitle) {
  const pictures = fixtureCards(cards);
  if (!pictures.length) return { imported: 0 };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: item, error: itemError } = await supabaseAdmin.from("discord_import_queue").select("status").eq("id", id).maybeSingle();
    if (itemError || !item) throw new Error("Fixture post not found.");
    if (item.status !== "pending") return { imported: 0 };
    const { data: guides, error } = await supabaseAdmin.from("sports_blogs").select("id,title,body,fixture_cards,updated_at").in("title", fixtureGuideNames(guideTitle)).limit(2);
    const guide = guides?.length === 1 ? guides[0] : null;
    if (error || !guide) throw new Error(`The ${guideTitle} guide could not be found uniquely.`);
    const merged = raw.trim() ? mergeSportsListingBlocks(String(guide.body ?? ""), plainListingToHtml(raw), { sourceZone: "gmt", guideTitle: guide.title }) : String(guide.body ?? "");
    if (!merged && pictures.some((picture) => !picture.postponed)) throw new Error("Fixture details could not be merged safely.");
    const body = raw.trim() ? plainListingToHtml(merged ?? "") : String(guide.body ?? "");
    assertStableSportsListing(parseSportsListingBlock(merged ?? ""), body);
    const next = parseSportsListingBlock(merged ?? "")[0];
    const excerpt = next?.time ? `${next.date ? next.date + " · " : ""}${next.time}` : (next?.date ?? null);
    let update = supabaseAdmin.from("sports_blogs").update({ body, excerpt, fixture_cards: mergeFixtureCards(guide.fixture_cards, pictures), updated_at: new Date().toISOString() }).eq("id", guide.id);
    update = guide.updated_at === null ? update.is("updated_at", null) : update.eq("updated_at", guide.updated_at);
    const { data: saved, error: saveError } = await update.select("id");
    if (saveError) throw new Error("The fixture card could not be sent to its league guide.");
    if (!saved?.length) continue;
    return { imported: pictures.length };
  }
  throw new Error("The guide changed during import. This fixture remains in the queue.");
}

/** All pictures are validated before writing; partial saves are safely repeatable. */
export async function publishFootballFixtures(id: string, results: { raw: string; cards: FixtureCardData[]; guideTitle: FixtureGuideTitle }[]) {
  for (const result of results) {
    if (!fixtureGuideTitles.includes(result.guideTitle) || fixtureCards(result.cards).length !== result.cards.length) throw new Error("Invalid fixture destination or pictures.");
  }
  let imported = 0;
  for (const guideTitle of fixtureGuideTitles) {
    const group = results.filter((r) => r.guideTitle === guideTitle);
    if (!group.length) continue;
    const result = await publishTargetFixturePost(id, group.map((r) => r.raw).join("\n\n"), group.flatMap((r) => r.cards), guideTitle);
    imported += result.imported;
  }
  if (!imported) return { imported: 0 };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("discord_import_queue").update({ status: "imported", raw_text: results.map((r) => r.raw).join("\n\n"), resolved_at: new Date().toISOString() }).eq("id", id).eq("status", "pending");
  if (error) throw new Error("Fixtures were saved but their queue status needs updating. Retrying will not duplicate pictures.");
  return { imported };
}
