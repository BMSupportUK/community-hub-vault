import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { desktopInstallStatus, issueDesktopInstallPin } from "./desktop-player-install.server";

/** Signed-in customer asks for a 24-hour website PIN for the Windows installer or the Mac app's first opening. */
export const createDesktopInstallPin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ platform: z.enum(["windows", "mac"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    return issueDesktopInstallPin(db, context.userId, data.platform);
  });

/** Guide display only: has this customer's download started, and has their PIN been accepted? */
export const getDesktopInstallStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    return desktopInstallStatus(db, context.userId, data.id);
  });
