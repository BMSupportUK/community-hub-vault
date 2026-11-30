import { expect, mock, test } from "bun:test";

const calls: { name: string; args: unknown }[] = [];
let answer: { data: unknown; error: unknown } = { data: { ok: true }, error: null };
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  rpc: async (name: string, args: unknown) => { calls.push({ name, args }); return answer; },
} }));
const { vpnTransfer } = await import("../src/lib/vpnresellers.server");

test("moving a purchased VPN binds the verified owner, destination and selected source", async () => {
  calls.length = 0; answer = { data: { ok: true }, error: null };
  expect(await vpnTransfer("owner", "destination", "current-holder")).toEqual({ ok: true });
  expect(calls).toEqual([{ name: "assign_numbered_player_vpn", args: { p_owner: "owner", p_target: "destination", p_source: "current-holder" } }]);
});

test("an unassigned purchased connection does not invent a source device", async () => {
  calls.length = 0; answer = { data: { ok: true }, error: null };
  await vpnTransfer("owner", "destination");
  expect(calls).toEqual([{ name: "assign_numbered_player_vpn", args: { p_owner: "owner", p_target: "destination" } }]);
});

test("rejected ownership or expired purchase never reports a successful transfer", async () => {
  answer = { data: { error: "That device is not linked to your account." }, error: null };
  expect(await vpnTransfer("other-owner", "destination", "source")).toEqual({ error: "That device is not linked to your account." });
  answer = { data: { error: "You do not have an active purchased VPN." }, error: null };
  expect(await vpnTransfer("owner", "destination", "source")).toEqual({ error: "You do not have an active purchased VPN." });
});

test("a database transfer failure never reports success or leaks private errors", async () => {
  answer = { data: null, error: new Error("private detail") };
  const result = await vpnTransfer("owner", "destination", "source");
  expect(result).toEqual({ error: "Couldn't switch the VPN. Refresh your devices and try again." });
});

test("the chosen VPN connection number reaches the atomic assignment unchanged", async () => {
  calls.length = 0; answer = { data: { ok: true }, error: null };
  await vpnTransfer("owner", "destination", undefined, 3);
  expect(calls).toEqual([{ name: "assign_numbered_player_vpn", args: { p_owner: "owner", p_target: "destination", p_number: 3 } }]);
});