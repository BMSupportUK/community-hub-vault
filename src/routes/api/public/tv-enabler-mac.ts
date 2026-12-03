import { createFileRoute } from "@tanstack/react-router";
import { logDownload } from "@/lib/download-log.server";

/**
 * Serves the latest available "BM Support Installer for Mac" zip (universal app, unsigned — right-click › Open first time).
 * Public on purpose, like the Windows download. Only returns a build an admin has marked available; no private data.
 */
export const Route = createFileRoute("/api/public/tv-enabler-mac")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: row } = await supabaseAdmin
          .from("app_builds")
          .select("id, app_name, file_path, version_name")
          .eq("app_name", "BM Support Installer for Mac")
          .eq("is_available", true)
          .not("file_path", "is", null)
          .order("is_current", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (!row?.file_path) return new Response("BM Support Installer for Mac not uploaded yet", { status: 404 });
        const { data: signed } = await supabaseAdmin.storage.from("app-builds").createSignedUrl(row.file_path as string, 600);
        if (!signed?.signedUrl) return new Response("App file unavailable", { status: 502 });
        const upstream = await fetch(signed.signedUrl);
        if (!upstream.ok) return new Response("App file unavailable", { status: 502 });
        const headers = new Headers({
          "content-type": "application/zip",
          "content-disposition": `attachment; filename="BM-Support-Installer-Mac-${row.version_name ?? "latest"}.zip"`,
          "cache-control": "no-store",
        });
        const len = upstream.headers.get("content-length");
        if (len) headers.set("content-length", len);
        await logDownload(request, { source: "enabler_mac", buildId: row.id, appName: row.app_name, version: row.version_name, bytes: Number(len) || null });
        return new Response(upstream.body, { status: 200, headers });
      },
    },
  },
});
