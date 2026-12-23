import { createFileRoute } from "@tanstack/react-router";
import picture from "@/assets/lioness-desert-shadows-v1.png.asset.json";

// Serve through the website address trusted by existing BM Player apps.
export const Route = createFileRoute("/player-themes/lioness-desert-shadows-v1.png")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const response = await fetch(new URL(picture.url, request.url));
        if (!response.ok) return new Response("Theme picture unavailable", { status: 502 });
        return new Response(response.body, {
          headers: {
            "Content-Type": "image/png",
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});