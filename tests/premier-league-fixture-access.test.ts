import { expect, mock, test } from "bun:test";
mock.module("@tanstack/react-start", () => ({ createServerFn: () => {
  let validate: (d: unknown) => unknown;
  const builder = { middleware: () => builder, inputValidator: (v: typeof validate) => { validate = v; return builder; }, handler: (handler: unknown) => ({ validate, handler }) };
  return builder;
} }));
mock.module("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
const picture = { title: "Arsenal v Manchester United", date: "Sunday 20 December 2026", time: "16:30", path: "11111111-1111-1111-1111-111111111111/0.png" };
let signed = 0;
let started = 0;
mock.module("@/lib/premier-league-direct-import.server", () => ({ startDirectFixturePost: async () => { started++; } }));
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { storage: { from: (bucket: string) => {
  expect(bucket).toBe("sports-fixture-cards");
  return { createSignedUrls: async (paths: string[], expires: number) => { signed++; expect(paths).toEqual([picture.path]); expect(expires).toBe(3600); return { data: [{ path: picture.path, signedUrl: "https://example.test/private-signed-picture" }], error: null }; } };
} } } }));
async function read(guide: unknown, error: unknown = null) {
  const fn = (await import("../src/lib/premier-league-fixture-cards.functions")).getGuideFixturePictures as unknown as { handler: (d: unknown) => Promise<unknown> };
  const q = { select: () => q, eq: (column: string, id: string) => { expect(column).toBe("id"); expect(id).toBe("11111111-1111-1111-1111-111111111111"); return q; }, maybeSingle: async () => ({ data: guide, error }) };
  return fn.handler({ data: { id: "11111111-1111-1111-1111-111111111111" }, context: { userId: "member", supabase: { from: (table: string) => { expect(table).toBe("sports_blogs"); return q; } } } });
}
test("member picture links are signed only after the caller can read the Premier League guide", async () => {
  signed = 0;
  await expect(read(null)).rejects.toThrow("Guide not available");
  await expect(read({ title: "EPL", fixture_cards: [picture] }, new Error("RLS denied"))).rejects.toThrow("Guide not available");
  expect(signed).toBe(0);
  expect(await read({ title: "EPL | Premier League", fixture_cards: [picture] })).toEqual({ pictures: [{ ...picture, url: "https://example.test/private-signed-picture" }] });
  expect(signed).toBe(1);
});
test("other sports and Premier League text-only guides never sign pictures", async () => {
  signed = 0;
  expect(await read({ title: "NFL Sunday Ticket", fixture_cards: [picture] })).toEqual({ pictures: [] });
  expect(await read({ title: "Premier League", fixture_cards: [] })).toEqual({ pictures: [] });
  expect(signed).toBe(0);
});
test("direct fixture resends require a verified staff role", async () => {
  started = 0;
  const fn = (await import("../src/lib/premier-league-fixture-cards.functions")).readPremierLeaguePictures as unknown as { handler: (d: unknown) => Promise<unknown> };
  const send = (role: string) => {
    const q = { select: () => q, eq: async () => ({ data: [{ role }], error: null }) };
    return fn.handler({ data: { id: "11111111-1111-1111-1111-111111111111", date: "20/12/2026", attempt: "22222222-2222-2222-2222-222222222222" }, context: { userId: "user", supabase: { from: () => q } } });
  };
  await expect(send("member")).rejects.toThrow("Staff only");
  expect(started).toBe(0);
  expect(await send("staff")).toEqual({ started: true });
  expect(started).toBe(1);
});
test("iFollow pictures keep the same member-access check and private signed links", async () => {
  signed = 0;
  for (const title of ["iFollow | Championship", "iFollow | League One", "iFollow | League Two"]) {
    expect(await read({ title, fixture_cards: [picture] })).toEqual({ pictures: [{ ...picture, url: "https://example.test/private-signed-picture" }] });
  }
  expect(signed).toBe(3);
});

test("EFL Trophy pictures require guide access and remain private", async () => {
  signed = 0;
  expect(await read({ title: "EFL Trophy Streams", fixture_cards: [picture] })).toEqual({ pictures: [{ ...picture, url: "https://example.test/private-signed-picture" }] });
  expect(signed).toBe(1);
  await expect(read(null)).rejects.toThrow("Guide not available");
  expect(signed).toBe(1);
});

test("National League TV pictures require guide access and use private signed links", async () => {
  signed = 0;
  expect(await read({ title: "National League TV", fixture_cards: [picture] })).toEqual({ pictures: [{ ...picture, url: "https://example.test/private-signed-picture" }] });
  await expect(read(null)).rejects.toThrow("Guide not available");
  expect(signed).toBe(1);
});

test("NFL Game Pass pictures retain guide-access checks and private signed links", async () => {
  signed = 0;
  for (const title of ["NFL Games Pass", "NFL Game Pass"]) {
    expect(await read({ title, fixture_cards: [picture] })).toEqual({ pictures: [{ ...picture, url: "https://example.test/private-signed-picture" }] });
  }
  await expect(read(null)).rejects.toThrow("Guide not available");
  expect(signed).toBe(2);
});
