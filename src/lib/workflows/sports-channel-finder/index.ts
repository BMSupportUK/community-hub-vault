import { createWorkflow, daily, defineSchedule } from "@lovable.dev/workflows-sdk";
import { refreshSportsChannelFinder } from "../../sports-channel-finder-refresh.server";

export const sportsChannelFinder = createWorkflow({
  id: "sports-channel-finder", version: "v1",
  description: "Checks the sports channel directory daily and updates the private BM Sports Channel Finder PDF when channels change.",
}).handler(async (ctx) => {
  return await ctx.step("refresh-channel-finder", () => refreshSportsChannelFinder(), {
    retry: { maxAttempts: 3, backoff: "exponential", baseMs: 1000 },
    meta: { title: "Update channel finder", description: `Checks the current service catalogue and refreshes BM Sports Channel Finder.
- Adds newly listed sports channels and removes channels no longer in the catalogue.
- Excludes entertainment, adult, radio, test and UHD-only categories.
- Keeps the existing PDF if the source fails or returns no sports channels.
- Replaces the PDF only when channel names or category locations change; records every successful daily check.
- Keeps the PDF private under the Sports Guide's existing access rules; sends nothing to other services.` },
  });
});

export const sportsChannelFinderSchedule = defineSchedule({
  id: "sports-channel-finder-daily", workflow: sportsChannelFinder,
  cadence: daily({ at: [6] }), timeZone: "Europe/London", input: {}, overlapPolicy: "skip",
});