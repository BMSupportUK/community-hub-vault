import { createFileRoute } from "@tanstack/react-router";
import { TvRemotePage } from "@/components/tv/TvRemotePage";

export const Route = createFileRoute("/_authenticated/_approved/tv-remote")({
  component: TvRemotePage,
  head: () => ({
    meta: [
      { title: "TV Remote | BM Support Staff" },
      { name: "description", content: "Connect to a customer's TV with its six-digit Helper code or answer a TV help request." },
      { property: "og:title", content: "TV Remote | BM Support Staff" },
      { property: "og:description", content: "Connect to a customer's TV with its six-digit Helper code or answer a TV help request." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
