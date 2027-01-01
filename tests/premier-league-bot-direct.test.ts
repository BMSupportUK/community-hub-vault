import { afterAll, beforeEach, expect, mock, test } from "bun:test";
import { generateKeyPairSync, sign } from "node:crypto";
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const savedKey = process.env["DISCORD_APP_PUBLIC_KEY"];
process.env["DISCORD_APP_PUBLIC_KEY"] = publicKey.export({ format: "der", type: "spki" }).subarray(-32).toString("hex");
afterAll(() => { if (savedKey === undefined) delete process.env["DISCORD_APP_PUBLIC_KEY"]; else process.env["DISCORD_APP_PUBLIC_KEY"] = savedKey; });
const starts: string[] = [];
const rugbyTextStarts: string[] = [];
let existing = false;
mock.module("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
mock.module("@/lib/premier-league-direct-import.server", () => ({ startDirectFixturePost: async (id: string) => { starts.push(id); return { runId: "run" }; } }));
mock.module("@/lib/rugby-pass-import.server", () => ({ startRugbyPassPost: async (id: string) => { rugbyTextStarts.push(id); return { runId: "rugby-run" }; } }));
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: () => {
  let inserted = false;
  const query = { select: () => query, eq: () => query, gte: () => query, order: () => query, limit: () => query, insert: () => { inserted = true; return query; }, then: (resolve: (v: unknown) => void) => resolve({ error: null, data: inserted || existing ? [{ id: "post", status: "pending" }] : [] }) };
  return query;
} } }));
const route = (await import("../src/routes/api/public/discord/interactions")).Route as unknown as { server: { handlers: { POST: (arg: { request: Request }) => Promise<Response> } } };
beforeEach(() => { starts.length = 0; rugbyTextStarts.length = 0; existing = false; });
async function send(caption: string, picture = true, validSignature = true) {
  const body = JSON.stringify({ type: 2, data: { type: 3, target_id: "message", resolved: { messages: { message: { content: caption, attachments: picture ? [{ url: "https://cdn.discordapp.com/attachments/1/2/fixture.png", filename: "fixture.png", size: 2000 }] : [] } } } } });
  const timestamp = "1808236800";
  const signature = sign(null, Buffer.from(timestamp + body), privateKey).toString("hex");
  return route.server.handlers.POST({ request: new Request("http://localhost/api/public/discord/interactions", { method: "POST", body, headers: { "x-signature-timestamp": timestamp, "x-signature-ed25519": validSignature ? signature : "invalid" } }) });
}
test("date-only fixture captions go straight to picture league validation", async () => {
  const response = await send("20/12/2026");
  expect(starts).toEqual(["post"]);
  expect((await response.json()).type).toBe(4);
});
test("team-only and image-only fixture posts also start direct processing", async () => {
  await send("Arsenal v Manchester United"); await send("");
  expect(starts).toEqual(["post", "post"]);
});
test("duplicate pending picture posts reuse their existing record", async () => {
  existing = true; const response = await send("20/12/2026");
  expect(starts).toEqual(["post"]);
  const message = (await response.json()).data.content;
  expect(message).not.toContain("review queue");
});
test("other sports text retains the existing review queue with no picture workflow", async () => {
  await send("NFL Sunday Ticket\nNFL 14: SNF 4:25pm ET | 9:05pm UK Cowboys at Rams", false);
  expect(starts).toHaveLength(0);
});
test("unsigned Discord requests never start a fixture import", async () => {
  expect((await send("20/12/2026", true, false)).status).toBe(401);
  expect(starts).toHaveLength(0);
});
test("Discord is answered at once and the reply is completed afterwards", async () => {
  const body = JSON.stringify({ type: 2, application_id: "app", token: "tok", data: { type: 3, target_id: "message", resolved: { messages: { message: { content: "20/12/2026", attachments: [{ url: "https://cdn.discordapp.com/attachments/1/2/fixture.png", filename: "fixture.png", size: 2000 }] } } } } });
  const timestamp = "1808236800";
  const request = new Request("http://localhost/api/public/discord/interactions", { method: "POST", body, headers: { "x-signature-timestamp": timestamp, "x-signature-ed25519": sign(null, Buffer.from(timestamp + body), privateKey).toString("hex") } });
  const tasks: Promise<unknown>[] = [];
  Object.assign(request, { waitUntil: (task: Promise<unknown>) => { tasks.push(task); } });
  const realFetch = globalThis.fetch;
  const edits: { url: string; content: string }[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => { edits.push({ url: String(url), content: JSON.parse(String(init.body)).content }); return new Response("{}"); }) as unknown as typeof fetch;
  try {
    const response = await route.server.handlers.POST({ request });
    expect(await response.json()).toEqual({ type: 5, data: { flags: 64 } });
    expect(edits).toHaveLength(0);
    await Promise.all(tasks);
    expect(starts).toEqual(["post"]);
    expect(edits).toHaveLength(1);
    expect(edits[0]?.url).toBe("https://discord.com/api/v10/webhooks/app/tok/messages/@original");
  } finally { globalThis.fetch = realFetch; }
});

test("NFL Sunday game picture goes straight to the fixture workflow, including pending retries", async () => {
  for (const retry of [false, true]) {
    existing = retry;
    const response = await send("NFL Sunday Ticket\n27/12/2026");
    const reply = (await response.json()).data.content;
    expect(reply).toContain("NFL Game Pass");
    expect(reply).toContain("Sending fixture pictures straight");
  }
  expect(starts).toEqual(["post", "post"]);
});


test("NBA League Pass picture starts direct processing and reuses a pending post", async () => {
  for (const retry of [false, true]) {
    existing = retry;
    const response = await send("NBA League Pass\n28/12/2026");
    expect((await response.json()).data.content).toContain("NBA League Pass");
  }
  expect(starts).toEqual(["post", "post"]);
});


test("Center Ice picture starts direct processing and reuses a pending post", async () => {
  for (const retry of [false, true]) {
    existing = retry;
    const response = await send("NHL Center Ice\n28/12/2026");
    const reply = (await response.json()).data.content;
    expect(reply).toContain("NHL Center Ice");
    expect(reply).toContain("Sending fixture pictures straight");
  }
  expect(starts).toEqual(["post", "post"]);
});

test("Rugby Pass pictures take the picture workflow even with channel listings and pending retries", async () => {
  for (const caption of [
    "Rugby Pass\n01/01/2027\nRugby Pass 01: Munster v Leinster 19:45",
    "**VIP | Rugby Pass**\n01/01/2027\nRugby Pass 01:\nMunster v Leinster 19:45\nRugby Pass 02:\nBath v Leicester 17:30",
  ]) {
    for (const retry of [false, true]) {
      existing = retry;
      const response = await send(caption);
      expect((await response.json()).data.content).toContain("Sending fixture pictures straight");
    }
  }
  expect(starts).toEqual(["post", "post", "post", "post"]);
  expect(rugbyTextStarts).toEqual([]);
});

test("Rugby Pass without a picture retains direct text import", async () => {
  await send("Rugby Pass\n01/01/2027\nRugby Pass 01: Munster v Leinster 19:45", false);
  expect(starts).toEqual([]);
  expect(rugbyTextStarts).toEqual(["post"]);
});
test("Cymru TV pictures with listing captions start direct imports on send and retry", async () => {
  for (const retry of [false, true]) {
    existing = retry;
    const response = await send("**Cymru TV**\n01/01/2027\nBarry Town v Caernarfon\n14:30 GMT\nCymru Football 1");
    expect((await response.json()).data.content).toContain("Cymru Football TV");
  }
  expect(starts).toEqual(["post", "post"]);
  expect(rugbyTextStarts).toEqual([]);
});
test("Cymru text-only listings retain their existing review path", async () => {
  await send("Cymru TV\n01/01/2027\nBarry Town v Caernarfon\n14:30 GMT\nCymru Football 1", false);
  expect(starts).toEqual([]);
});
test("Scottish Premier League pictures with listing captions start on send and retry", async () => {
  for (const retry of [false, true]) {
    existing = retry;
    const response = await send("**SC | Scottish Premiership**\n02/01/2027\nCeltic v Rangers\n12:30 GMT\nSky Sports Football");
    expect((await response.json()).data.content).toContain("Scotland Premier League Streams");
  }
  expect(starts).toEqual(["post", "post"]);
  expect(rugbyTextStarts).toEqual([]);
});
test("Scottish text-only listings retain review rather than start a picture import", async () => {
  await send("Scottish Premier League Streams\n02/01/2027\nCeltic v Rangers\n12:30 GMT\nSky Sports Football", false);
  expect(starts).toEqual([]);
});
