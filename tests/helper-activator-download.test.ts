import { afterEach, expect, mock, test } from "bun:test";
const entries: unknown[] = [];
mock.module("@/lib/download-log.server", () => ({ logDownload: async (_request: Request, entry: unknown) => { entries.push(entry); } }));
const { serveHelperActivator } = await import("../src/lib/helper-activator-download.server");
const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; entries.length = 0; });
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
  expect(response.headers.get("content-disposition")).toContain("BM-Helper-Activator-1.0.0-Android.apk");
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