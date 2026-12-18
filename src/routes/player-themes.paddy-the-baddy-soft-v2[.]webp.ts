import { createFileRoute } from "@tanstack/react-router";
import picture from "@/assets/paddy-the-baddy-soft-v2.webp.asset.json";

// A fresh picture address avoids reusing the brighter version cached by players.
export const Route = createFileRoute("/player-themes/paddy-the-baddy-soft-v2.webp")({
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