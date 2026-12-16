import { createFileRoute } from "@tanstack/react-router";
import { logDownload } from "@/lib/download-log.server";

/** Public release installer only; never serves Android updates or device data. */
export const Route = createFileRoute("/api/public/player-windows")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: row } = await supabaseAdmin.from("app_builds")
          .select("id, app_name, file_path, version_name, file_size")
          .eq("app_name", "BM Player for Windows")
          // The first website-PIN release is stored not-current so the site published before this guide keeps
          // handing out the previous release; this code serves it as soon as it is live. Newest row wins.
          .eq("is_available", true).or("is_current.eq.true,version_name.eq.0.4.167")
          .order("created_at", { ascending: false }).limit(1).maybeSingle();
        if (!row?.file_path || !row.file_path.endsWith(".exe")) return new Response("Windows installer unavailable", { status: 404 });
        if (new URL(request.url).searchParams.get("info") === "1") {
          return Response.json({ version: row.version_name, bytes: row.file_size }, { headers: { "cache-control": "no-store" } });
        }
        const { data: signed } = await supabaseAdmin.storage.from("app-builds").createSignedUrl(row.file_path, 600);
        if (!signed?.signedUrl) return new Response("Installer unavailable", { status: 502 });
        const range = request.headers.get("range");
        const upstream = await fetch(signed.signedUrl, { headers: range && /^bytes=\d*-\d*$/.test(range) ? { Range: range } : {} });
        if (!upstream.ok) return new Response("Installer unavailable", { status: 502 });
        const version = (row.version_name || "latest").replace(/[^\w.-]/g, "");
        const headers = new Headers({
          "content-type": "application/octet-stream",
          "content-disposition": `attachment; filename="BM-Player-Windows-${version}.exe"`,
          "cache-control": "no-store",
        });
        for (const key of ["content-length", "content-range", "accept-ranges"]) {
          const value = upstream.headers.get(key);
          if (value) headers.set(key, value);
        }
        if (!request.headers.get("range")) {
          const { markDesktopDownload } = await import("@/lib/desktop-player-install.server");
          await markDesktopDownload(supabaseAdmin, new URL(request.url).searchParams.get("g"), "windows");
        }
        await logDownload(request, { source: "player_windows", buildId: row.id, appName: row.app_name, version: row.version_name, bytes: row.file_size });
        return new Response(upstream.body, { status: upstream.status, headers });
      },
    },
  },
});