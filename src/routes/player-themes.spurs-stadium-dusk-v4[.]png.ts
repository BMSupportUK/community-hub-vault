import { createFileRoute } from "@tanstack/react-router";
import picture from "@/assets/spurs-stadium-dusk-v4.png.asset.json";

export const Route = createFileRoute("/player-themes/spurs-stadium-dusk-v4.png")({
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