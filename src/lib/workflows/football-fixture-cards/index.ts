import { footballFixtureCardsV7 } from "./v7";
import { createWorkflow } from "@lovable.dev/workflows-sdk";
import { loadDirectFixturePost, holdDirectFixturePost } from "../../premier-league-direct-import.server";
import { readQueuedFootballGridPictures } from "../../football-fixture-grid.server";
import { publishFootballFixtures } from "../../football-fixture-publish.server";

export const footballFixtureCards = createWorkflow({
  id: "football-fixture-cards", version: "v8",
  description: "Sends Discord Premier League, iFollow, EFL Trophy, National League TV, Rugby Pass, NFL Game Pass, NBA League Pass and NHL Center Ice fixture cards directly to their existing league guides. Missing dates and unreadable pictures stay in review; other sports remain unchanged.",
}).previousVersions([footballFixtureCardsV7]).handler(async (ctx) => {
  const post = await ctx.step("load-post", () => loadDirectFixturePost(ctx.input), { meta: {
    title: "Load fixture post", description: "Reads the pending Discord post and up to ten attached fixture pictures. Already imported or deleted posts are not imported again.",
  } });
  let failure = "";
  let imported = 0;
  try {
    const results = await Promise.all(post.attachments.map((attachment) => ctx.step(`read-picture-${attachment.index}`, () => readQueuedFootballGridPictures(post.id, { ...post.parsed, fixture_attachments: [attachment] }, post.date, attachment.index, post.received, true, true, true, true), { timeout: 600000, retry: { maxAttempts: 1 }, meta: {
      title: "Read fixture picture", description: "Reads every match in a Premier League, iFollow, EFL Trophy, National League TV, Rugby Pass, NFL Game Pass, NBA League Pass or NHL Center Ice fixture picture and saves it privately. Requires a date from the post, picture or staff; a card showing only day and month takes the year closest to when it was sent, and no day is ever guessed. Explicit Championship, League One and League Two labels determine the iFollow guide; EFL Trophy badges go only to EFL Trophy Streams with their numbered EFL channels; National League badges go only to National League TV with the channels shown on the card; Rugby Pass badges go only to Rugby Pass with their numbered channels; NFL Sunday game cards go only to NFL Game Pass, with every supplied channel and UK start time; NBA League Pass cards go only to NBA League Pass, never NBA Channels or WNBA, with supplied channels and stated UK dates and times; NHL Center Ice cards go only to NHL Center Ice, converting the stated Eastern start to the UK date and time and preserving numbered NHL feeds; each picture shows once and complete; other sports are not published.", group: { id: "fixture-pictures", label: "Fixture pictures" },
    } })));
    const result = await ctx.step("publish-fixtures", () => publishFootballFixtures(post.id, results), { retry: { maxAttempts: 3, backoff: "exponential", baseMs: 1000 }, meta: {
      title: "Send to league guides", description: "Adds pictures and their exact fixture details to the matching existing Premier League, iFollow, EFL Trophy, National League TV, Rugby Pass, NFL Game Pass, NBA League Pass or NHL Center Ice guide. Preserves other fixtures and publication status. Repeated imports do not duplicate pictures.",
    } });
    imported = result.imported;
  } catch (error) { failure = error instanceof Error ? error.message : "The fixture picture needs manual review."; }
  if (failure) {
    await ctx.step("hold-for-review", () => holdDirectFixturePost(post.id, failure), { meta: {
      title: "Show import issue", description: "Keeps the picture in the review queue and shows why it could not be sent. Missing dates can be entered there before sending straight to its league guide.", branches: [{ id: "import-failed", description: "The fixture could not be imported" }],
    } });
  }
  return { imported, needsReview: Boolean(failure) };
});