import { expect, mock, test } from "bun:test";

mock.module("@tanstack/react-start", () => ({ createServerFn: () => {
  let validate: (d: unknown) => unknown;
  const builder = {
    middleware: () => builder,
    inputValidator: (v: typeof validate) => { validate = v; return builder; },
    handler: (handler: unknown) => ({ validate, handler }),
  };
  return builder;
} }));
mock.module("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));

const guideId = "11111111-1111-1111-1111-111111111111";
const card = {
  title: "Arsenal v Manchester United",
  date: "Sunday 20 December 2026",
  time: "16:30",
  path: "22222222-2222-2222-2222-222222222222/0.png",
};
let inserted: Record<string, unknown>[] = [];
let saveError: { code: string } | null = null;

function context(role: string, guide: unknown = { title: "English Premier League", fixture_cards: [card] }) {
  return {
    userId: "admin-user",
    supabase: {
      from: (table: string) => {
        if (table === "user_roles") {
          const query = { select: () => query, eq: async () => ({ data: [{ role }], error: null }) };
          return query;
        }
        if (table === "sports_blogs") {
          const query = {
            select: () => query,
            eq: () => query,
            maybeSingle: async () => ({ data: guide, error: null }),
          };
          return query;
        }
        if (table === "sports_fixture_postponements") {
          return { insert: async (row: Record<string, unknown>) => {
            inserted.push(row);
            return { error: saveError };
          } };
        }
        throw new Error(`Unexpected table ${table}`);
      },
    },
  };
}

async function postpone(role: string, fixturePath = card.path, guide?: unknown) {
  const fn = (await import("../src/lib/premier-league-fixture-cards.functions")).postponeGuideFixture as unknown as {
    handler: (args: unknown) => Promise<{ postponed: boolean; fixturePath: string }>;
  };
  return fn.handler({ data: { id: guideId, fixturePath }, context: context(role, guide) });
}

test("only the admin role can postpone a fixture", async () => {
  inserted = [];
  saveError = null;
  await expect(postpone("member")).rejects.toThrow("Admin access required");
  await expect(postpone("management")).rejects.toThrow("Admin access required");
  expect(inserted).toHaveLength(0);
  expect(await postpone("admin")).toEqual({ postponed: true, fixturePath: card.path });
  expect(inserted).toEqual([{
    blog_id: guideId,
    fixture_path: card.path,
    fixture_title: card.title,
    postponed_by: "admin-user",
  }]);
});

test("an admin cannot postpone a picture that does not belong to the guide", async () => {
  inserted = [];
  await expect(postpone("admin", "33333333-3333-3333-3333-333333333333/0.png")).rejects.toThrow("Fixture not found");
  expect(inserted).toHaveLength(0);
});

test("postponing the same fixture twice is harmless", async () => {
  inserted = [];
  saveError = { code: "23505" };
  expect(await postpone("admin")).toEqual({ postponed: true, fixturePath: card.path });
  saveError = { code: "42501" };
  await expect(postpone("admin")).rejects.toThrow("Could not postpone fixture");
  saveError = null;
});

test("non-picture guides cannot use the fixture-postponement action", async () => {
  inserted = [];
  await expect(postpone("admin", card.path, { title: "General sports", fixture_cards: [card] })).rejects.toThrow("Fixture cards are not available here");
  expect(inserted).toHaveLength(0);
});
