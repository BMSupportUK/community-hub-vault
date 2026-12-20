import { createFileRoute } from "@tanstack/react-router";
import picture from "@/assets/speedway-grand-prix-soft-v1.webp.asset.json";

// Serve through the website address trusted by existing BM Player apps.
export const Route = createFileRoute("/player-themes/speedway-grand-prix-soft-v1.webp")({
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