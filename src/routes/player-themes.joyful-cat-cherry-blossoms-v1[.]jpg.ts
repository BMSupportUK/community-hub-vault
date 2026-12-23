import { createFileRoute } from "@tanstack/react-router";
import picture from "@/assets/joyful-cat-cherry-blossoms-v1.jpg.asset.json";

export const Route = createFileRoute("/player-themes/joyful-cat-cherry-blossoms-v1.jpg")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const response = await fetch(new URL(picture.url, request.url));
        if (!response.ok) return new Response("Theme picture unavailable", { status: 502 });
        return new Response(response.body, {
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});