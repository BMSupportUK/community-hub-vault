import { createWorkflow } from "@lovable.dev/workflows-sdk";
import { z } from "zod";
import { publishRugbyPassPost } from "../../rugby-pass-import.server";

export const rugbyPassImport = createWorkflow({
  id: "rugby-pass-import", version: "v1",
  description: "Sends sports-bot Rugby Pass text listings directly to the existing Rugby Pass guide.",
  input: z.object({ id: z.string().uuid() }),
}).handler(async (ctx) => {
  return await ctx.step("publish-rugby-pass", () => publishRugbyPassPost(ctx.input.id), {
    retry: { maxAttempts: 3, backoff: "exponential", baseMs: 1000 },
    meta: { title: "Send to Rugby Pass", description: `Sends the selected Discord listing directly to the existing Rugby Pass guide.
- Keeps each match date, UK time and numbered Rugby Pass channel.
- Invalid or undated listings stay in review without changing the guide.
- Preserves other fixtures, pictures, adverts and publication status.
- Repeated sends never duplicate matches or create another guide.` },
  });
});