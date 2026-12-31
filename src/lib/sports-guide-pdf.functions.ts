import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canReadSportsGuidePdf, SPORTS_GUIDE_PDF_PATH } from "@/lib/sports-guide-pdf";
import { FINDER_MANIFEST_PATH, FINDER_PDF_PATH, type FinderManifest } from "@/lib/sports-channel-finder";

export const openSportsGuidePdf = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [roles, permission] = await Promise.all([
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
      context.supabase.from("page_permissions").select("allowed_roles").eq("page_key", "sports-guides").maybeSingle(),
    ]);
    if (roles.error || permission.error || !canReadSportsGuidePdf(
      (roles.data ?? []).map((row) => row.role),
      permission.data ? permission.data.allowed_roles ?? [] : null,
    )) throw new Error("This guide is not available for your account.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const current = await supabaseAdmin.storage.from("guide-files").download(FINDER_MANIFEST_PATH);
    let manifest: FinderManifest | null = null;
    if (current.data) manifest = JSON.parse(await current.data.text()) as FinderManifest;
    const { data, error } = await supabaseAdmin.storage.from("guide-files")
      .createSignedUrl(manifest ? FINDER_PDF_PATH : SPORTS_GUIDE_PDF_PATH, 60);
    if (error || !data?.signedUrl) throw new Error("This guide could not be opened. Please try again.");
    return { url: data.signedUrl, checkedAt: manifest?.checkedAt ?? null, updatedAt: manifest?.updatedAt ?? null };
  });