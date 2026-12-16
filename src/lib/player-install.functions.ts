import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { issuePlayerInstallTransfer, playerInstallOpened, renewPlayerInstallPin } from "./player-install.server";

/** Signed-in customer asks for a personal 24-hour BM Player download code for Downloader or BM Support File Manager. */
export const createPlayerInstallLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    return issuePlayerInstallTransfer(db, context.userId);
  });

/** True once a new BM Player has opened on the connection that used this customer's own download code. Guide display only. */
export const checkPlayerInstallOpened = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ transferId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    return { opened: await playerInstallOpened(db, context.userId, data.transferId) };
  });

/** Signed-in customer asks for a new website PIN for their own live BM Player download code. */
export const createPlayerInstallPin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ transferId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    return renewPlayerInstallPin(db, context.userId, data.transferId);
  });
