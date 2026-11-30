import { createFileRoute, redirect } from "@tanstack/react-router";

// Old address kept so existing links and emails still work.
export const Route = createFileRoute("/boro-predictions")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/mfc-predictions", search: search as never, statusCode: 301 });
  },
});
