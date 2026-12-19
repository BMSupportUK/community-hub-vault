import { expect, mock, test } from "bun:test";

type HandlerInput = { data: { gate: string }; context: { userId: string; claims: Record<string, unknown> } };
mock.module("@tanstack/react-start", () => ({ createServerFn: () => {
  let validate: (input: unknown) => unknown;
  const builder = {
    middleware: () => builder,
    inputValidator: (validator: typeof validate) => { validate = validator; return builder; },
    handler: (handler: (input: HandlerInput) => Promise<unknown>) => ({ validate: (input: unknown) => validate(input), handler }),
  };
  return builder;
} }));
mock.module("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
const filters: [string, unknown][] = [];
let error: Error | null = null;
const query = { eq: (key: string, value: unknown) => { filters.push([key, value]); return query; }, then: (resolve: (value: unknown) => void) => resolve({ error }) };
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: (table: string) => { expect(table).toBe("sensitive_gate_sessions"); return { delete: () => query }; } } }));
type FunctionUnderTest = { validate: (data: unknown) => unknown; handler: (input: HandlerInput) => Promise<unknown> };
async function functionUnderTest() {
  const module = await import("../src/lib/security-gates.functions");
  return module.revokeSensitiveGate as unknown as FunctionUnderTest;
}
test("player panel revocation validates player and deletes only the caller's current player session", async () => {
  const fn = await functionUnderTest();
  expect(fn.validate({ gate: "player" })).toEqual({ gate: "player" });
  expect(() => fn.validate({ gate: "dashboard" })).toThrow();
  filters.length = 0; error = null;
  expect(await fn.handler({ data: { gate: "player" }, context: { userId: "owner", claims: { session_id: "session-1" } } })).toEqual({ revoked: true });
  expect(filters).toEqual([["user_id", "owner"], ["session_id", "session-1"], ["gate", "player"]]);
});
test("player panel revocation never reports success without a session or on a failed write", async () => {
  const fn = await functionUnderTest(); filters.length = 0;
  expect(await fn.handler({ data: { gate: "player" }, context: { userId: "owner", claims: {} } })).toEqual({ revoked: false });
  expect(filters).toEqual([]);
  error = new Error("Write failed");
  await expect(fn.handler({ data: { gate: "player" }, context: { userId: "owner", claims: { session_id: "session-1" } } })).rejects.toThrow("Unable to lock this section.");
});
