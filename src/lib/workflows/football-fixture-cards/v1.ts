import { createWorkflow } from "@lovable.dev/workflows-sdk";
import { loadDirectFixturePost, holdDirectFixturePost } from "../../premier-league-direct-import.server";
import { readQueuedFootballPictures } from "../../football-fixture-pictures.server";
import { publishFootballFixtures } from "../../football-fixture-publish.v1.server";

export const footballFixtureCardsV1 = createWorkflow({
  id: "football-fixture-cards", version: "v1",
  description: "Sends Discord Premier League and iFollow fixture cards directly to their existing league guides. Missing dates and unreadable pictures stay in review; other sports remain unchanged.",
}).handler(async (ctx) => {
  const post = await ctx.step("load-post", () => loadDirectFixturePost(ctx.input), { meta: {
    title: "Load fixture post", description: "Reads the pending Discord post and up to ten attached fixture pictures. Already imported or deleted posts are not imported again.",
  } });
  let failure = "";
  let imported = 0;
  try {
    const results = await Promise.all(post.attachments.map((attachment) => ctx.step(`read-picture-${attachment.index}`, () => readQueuedFootballPictures(post.id, { ...post.parsed, fixture_attachments: [attachment] }, post.date, attachment.index), { timeout: 600000, retry: { maxAttempts: 1 }, meta: {
      title: "Read fixture picture", description: "Reads one Premier League or iFollow fixture picture and saves it privately. Requires a date from the post, picture or staff; never guesses a date. Explicit Championship, League One and League Two labels determine the iFollow guide; other sports are not published.", group: { id: "fixture-pictures", label: "Fixture pictures" },
    } })));
    const result = await ctx.step("publish-fixtures", () => publishFootballFixtures(post.id, results), { retry: { maxAttempts: 3, backoff: "exponential", baseMs: 1000 }, meta: {
      title: "Send to league guides", description: "Adds pictures and their exact fixture details to the matching existing Premier League or iFollow league guide. Preserves other fixtures and publication status. Repeated imports do not duplicate pictures.",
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