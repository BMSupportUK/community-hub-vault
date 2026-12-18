import { createFileRoute } from "@tanstack/react-router";
import picture from "@/assets/paddy-the-baddy-v1.webp.asset.json";

// Keep the website picture address trusted by existing Android and desktop players.
export const Route = createFileRoute("/player-themes/paddy-the-baddy-v1.webp")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const response = await fetch(new URL(picture.url, request.url));
        if (!response.ok) return new Response("Theme picture unavailable", { status: 502 });
        return new Response(response.body, {
          headers: {
            "Content-Type": "image/webp",
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});