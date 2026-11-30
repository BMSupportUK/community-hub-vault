import { beforeEach, expect, mock, test } from "bun:test";

const owner = "11111111-1111-4111-8111-111111111111";
const destination = "22222222-2222-4222-8222-222222222222";
const source = "33333333-3333-4333-8333-333333333333";
const calls: unknown[][] = [];
mock.module("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({
      data: { id: destination, user_id: owner, linked_at: new Date().toISOString(), last_seen_at: new Date().toISOString() },
    }) }) }) }),
  },
}));
mock.module("@/lib/vpnresellers.server", () => ({
  vpnSwitchHere: async (...args: unknown[]) => { calls.push(args); return { ok: true }; },
}));
const { Route } = await import("../src/routes/api/public/player");
const options = Route.options as unknown as {
  server: { handlers: { POST: (context: { request: Request }) => Promise<Response> } };
};
beforeEach(() => { calls.length = 0; });

test("player transfer forwards Single connection 1 and the existing source device to the verified destination", async () => {
  const response = await options.server.handlers.POST({ request: new Request("http://localhost/api/public/player", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "vpn_transfer", device_token: "a".repeat(64), source_device_id: source, connection_number: 1 }),
  }) });
  expect(response.status).toBe(200);
  expect(calls).toEqual([[owner, destination, source, 1]]);
});

test("a player cannot replace its verified transfer destination through request fields", async () => {
  await options.server.handlers.POST({ request: new Request("http://localhost/api/public/player", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "vpn_transfer", device_token: "a".repeat(64), source_device_id: source, connection_number: 1, target_device_id: source, user_id: source }),
  }) });
  expect(calls).toEqual([[owner, destination, source, 1]]);
});