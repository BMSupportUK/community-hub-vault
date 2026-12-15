import { afterEach, expect, mock, test } from "bun:test";
const entries: unknown[] = [];
mock.module("@/lib/download-log.server", () => ({ logDownload: async (_request: Request, entry: unknown) => { entries.push(entry); } }));
let saved: Record<string, unknown> | null = null;
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: saved }) }) }) }) } }));
const { serveHelperActivator } = await import("../src/lib/helper-activator-download.server");
const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; entries.length = 0; saved = null; });
test("Windows and Mac serve only their fixed release with attachment headers", async () => {
  for (const platform of ["windows", "mac"] as const) {
    globalThis.fetch = mock(async (input: RequestInfo | URL) => {
      expect(String(input)).toContain(platform === "windows" ? "Windows.exe" : "Mac-universal.zip");
      return new Response("release", { headers: { "content-length": "7" } });
    }) as typeof fetch;
    const response = await serveHelperActivator(new Request(`https://bmsupport.uk/api/public/helper-activator/${platform}`), platform);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain("attachment;");
    expect(await response.text()).toBe("release");
  }
  expect(entries).toHaveLength(2);
});
test("Android serves the signed APK with the installable content type", async () => {
  globalThis.fetch = mock(async (input: RequestInfo | URL) => {
    expect(String(input)).toContain("Android.apk");
    return new Response("signed-apk", { headers: { "content-length": "10" } });
  }) as typeof fetch;
  const response = await serveHelperActivator(new Request("https://bmsupport.uk/api/public/helper-activator/android"), "android");
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/vnd.android.package-archive");
  expect(response.headers.get("content-disposition")).toContain("Android.apk");
  expect(await response.text()).toBe("signed-apk");
  expect(entries).toHaveLength(1);
});
test("resumed download preserves the byte range and partial response", async () => {
  globalThis.fetch = mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
    expect(new Headers(init?.headers).get("range")).toBe("bytes=100-199");
    return new Response("partial", { status: 206, headers: { "content-range": "bytes 100-199/1000" } });
  }) as typeof fetch;
  const response = await serveHelperActivator(new Request("https://bmsupport.uk/api/public/helper-activator/windows", { headers: { range: "bytes=100-199" } }), "windows");
  expect(response.status).toBe(206);
  expect(response.headers.get("content-range")).toBe("bytes 100-199/1000");
});
test("missing file returns an error instead of downloading an error page", async () => {
  globalThis.fetch = mock(async () => new Response("missing", { status: 404 })) as typeof fetch;
  const response = await serveHelperActivator(new Request("https://bmsupport.uk/api/public/helper-activator/mac"), "mac");
  expect(response.status).toBe(502);
  expect(entries).toHaveLength(0);
});
test("a newly saved release is served and named without a website republish", async () => {
  saved = { version: "9.9.9", asset_url: "/__l5e/assets-v1/11111111-2222-3333-4444-555555555555/BM-Helper-Activator-9.9.9-Windows.exe", file_name: "BM-Helper-Activator-9.9.9-Windows.exe", file_size: 123, content_type: "application/octet-stream" };
  globalThis.fetch = mock(async (input: RequestInfo | URL) => {
    expect(String(input)).toBe("https://bmsupport.uk/__l5e/assets-v1/11111111-2222-3333-4444-555555555555/BM-Helper-Activator-9.9.9-Windows.exe");
    return new Response("new");
  }) as typeof fetch;
  const response = await serveHelperActivator(new Request("https://bmsupport.uk/api/public/helper-activator/windows"), "windows");
  expect(response.headers.get("content-disposition")).toContain("9.9.9-Windows.exe");
  expect((entries[0] as { version: string }).version).toBe("9.9.9");
  const info = await serveHelperActivator(new Request("https://bmsupport.uk/api/public/helper-activator/windows?info=1"), "windows");
  expect((await info.json()).version).toBe("9.9.9");
});
test("a saved release pointing outside our release files is ignored", async () => {
  saved = { version: "9.9.9", asset_url: "https://evil.example/x.exe", file_name: "x.exe", file_size: 1, content_type: "application/octet-stream" };
  globalThis.fetch = mock(async (input: RequestInfo | URL) => {
    expect(String(input)).toContain("https://bmsupport.uk/__l5e/assets-v1/");
    return new Response("bundled");
  }) as typeof fetch;
  const response = await serveHelperActivator(new Request("https://bmsupport.uk/api/public/helper-activator/windows"), "windows");
  expect(response.headers.get("content-disposition")).not.toContain("x.exe");
});
