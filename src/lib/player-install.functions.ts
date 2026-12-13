import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { issuePlayerInstallTransfer } from "./player-install.server";

/** Signed-in customer asks for a personal 24-hour BM Player download code for Downloader or BM Support File Manager. */
export const createPlayerInstallLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    return issuePlayerInstallTransfer(db, context.userId);
  });
