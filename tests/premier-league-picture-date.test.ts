import { afterAll, beforeEach, expect, mock, test } from "bun:test";
let fixture: { fixture_card: boolean; league: string; title: string; date: string | null; time: string; channels: string[] };
const uploaded: string[] = [];
const originalFetch = globalThis.fetch;
afterAll(() => { globalThis.fetch = originalFetch; });
mock.module("@lovable.dev/ai-gateway", () => ({ streamResponse: async () => (async function* () {
  yield { type: "response.output_text.delta", delta: JSON.stringify(fixture) };
  yield { type: "response.completed" };
})() }));
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { storage: { from: () => ({ upload: async (path: string) => { uploaded.push(path); return { error: null }; } }) } } }));
const { readQueuedFixturePictures } = await import("../src/lib/premier-league-fixture-cards.server");
const id = "64cd79c0-69ab-4293-8f4f-caa67c3e2c84";
const parsed = { raw: "", fixture_attachments: [{ url: "https://cdn.discordapp.com/attachments/1/2/card.png", filename: "card.png", size: 2000 }] };
beforeEach(() => {
  uploaded.length = 0;
  fixture = { fixture_card: true, league: "Premier League", title: "Arsenal v Manchester United", date: null, time: "16:30", channels: ["Sky Sports Main Event"] };
  globalThis.fetch = (async () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/png" } })) as typeof fetch;
});
test("a fixture picture without a date stays pending rather than guessing today's date", async () => {
  await expect(readQueuedFixturePictures(id, parsed, "")).rejects.toThrow("No date will be guessed");
  expect(uploaded).toHaveLength(0);
});
test("the customer's confirmed 20 December date is preserved with the picture and kickoff", async () => {
  const result = await readQueuedFixturePictures(id, parsed, "20/12/2026", 3);
  expect(result.cards).toEqual([{ title: fixture.title, date: "Sunday, 20 December 2026", time: "16:30", path: `${id}/3.png` }]);
  expect(uploaded).toEqual([`${id}/3.png`]);
  expect(result.raw).toContain("16:30 GMT");
});
test("non-Premier-League pictures never enter the Premier League guide", async () => {
  fixture.league = "NFL Sunday Ticket";
  await expect(readQueuedFixturePictures(id, parsed, "20/12/2026")).rejects.toThrow("Premier League only");
  expect(uploaded).toHaveLength(0);
});
test("impossible match dates cannot be saved", async () => {
  await expect(readQueuedFixturePictures(id, parsed, "31/02/2026")).rejects.toThrow("valid fixture date");
  expect(uploaded).toHaveLength(0);
});
test("live-site downloads use supported manual redirect mode", async () => {
  globalThis.fetch = (async (_url, options) => {
    expect(options?.redirect).toBe("manual");
    return new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/png" } });
  }) as typeof fetch;
  expect((await readQueuedFixturePictures(id, parsed, "20/12/2026")).cards).toHaveLength(1);
});
test("Discord redirects are rejected without following them or saving a picture", async () => {
  let calls = 0;
  globalThis.fetch = (async (_url, options) => {
    calls++;
    expect(options?.redirect).toBe("manual");
    return new Response(null, { status: 302, headers: { location: "https://untrusted.example/card.png" } });
  }) as typeof fetch;
  await expect(readQueuedFixturePictures(id, parsed, "20/12/2026")).rejects.toThrow("redirected");
  expect(calls).toBe(1);
  expect(uploaded).toHaveLength(0);
});
test("a logo attached to a listing is never saved as a fixture picture", async () => {
  fixture.fixture_card = false;
  await expect(readQueuedFixturePictures(id, parsed, "21/12/2026")).rejects.toThrow("not a fixture card");
  expect(uploaded).toHaveLength(0);
});
