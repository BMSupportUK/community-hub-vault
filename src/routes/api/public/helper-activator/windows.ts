import { createFileRoute } from "@tanstack/react-router";
import { serveHelperActivator } from "@/lib/helper-activator-download.server";

export const Route = createFileRoute("/api/public/helper-activator/windows")({
  server: { handlers: { GET: ({ request }) => serveHelperActivator(request, "windows") } },
});