// @ts-nocheck — route mocks and bun:test types are intentionally kept out of the app typecheck.
import { afterEach, beforeEach, expect, mock, test } from "bun:test";

const transferId = "transfer-1";
const buildId = "build-1";
const updates: Record<string, unknown>[] = [];
const logged: unknown[] = [];
const originalFetch = globalThis.fetch;
let fetchMock: ReturnType<typeof mock>;
let storedSize = 4;

mock.module("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      if (table === "app_transfers") {
        return {
          select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: {
            id: transferId,
            user_id: "user-1",
            build_id: buildId,
            expires_at: new Date(Date.now() + 60_000).toISOString(),
            download_count: 0,
            last_download_started_at: null,
          } }) }) }),
          update: (patch: Record<string, unknown>) => ({ eq: async () => {
            updates.push(patch);
            return { error: null };
          } }),
        };
      }
      if (table === "app_builds") {
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: {
          app_name: "Test app",
          version_name: "1.0",
          file_path: "test.apk",
          file_name: "Test.apk",
          is_available: true,
        } }) }) }) };
      }
      throw new Error(`Unexpected table ${table}`);
    },
    storage: {
      from: () => ({
        createSignedUrl: async () => ({ data: { signedUrl: "https://files.test/test.apk" } }),
        info: async () => ({ data: { size: storedSize } }),
      }),
    },
  },
}));
mock.module("@/lib/download-guess-limit.server", () => ({
  tooManyWrongCodes: async () => false,
  recordWrongCode: async () => {},
}));
mock.module("@/lib/download-log.server", () => ({
  logDownload: async (...args: unknown[]) => { logged.push(args); },
}));

const { Route } = await import("../src/routes/api/public/a/$token");
const options = Route.options as unknown as {
  server: { handlers: {
    GET: (context: { params: { token: string }; request: Request }) => Promise<Response>;
    HEAD: (context: { params: { token: string }; request: Request }) => Promise<Response>;
  } };
};

beforeEach(() => {
  storedSize = 4;
  updates.length = 0;
  logged.length = 0;
  fetchMock = mock(async () => new Response(new Uint8Array([0, 1, 2, 3]), {
    status: 200,
    headers: { "Content-Length": "4" },
  }));
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});
afterEach(() => { globalThis.fetch = originalFetch; });

function request(method = "GET", range?: string) {
  return new Request("https://bmsupport.uk/api/public/a/1234567", {
    method,
    headers: range ? { Range: range } : undefined,
  });
}

test("a completed APK download records every byte instead of remaining at zero", async () => {
  const response = await options.server.handlers.GET({ params: { token: "1234567" }, request: request() });
  expect(response.status).toBe(200);
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([0, 1, 2, 3]));
  expect(updates.at(-1)).toMatchObject({ last_download_status: "completed", last_download_bytes: 4 });
  expect(logged).toHaveLength(1);
});

test("completion is saved before the final bytes reach the Device, without relying on flush", async () => {
  const response = await options.server.handlers.GET({ params: { token: "1234567" }, request: request() });
  const reader = response.body!.getReader();
  const chunk = await reader.read();
  expect(chunk.value).toEqual(new Uint8Array([0, 1, 2, 3]));
  expect(updates.some((patch) => patch.last_download_status === "completed" && patch.last_download_bytes === 4)).toBe(true);
  await reader.cancel();
});

test("a large download reports live progress before it finishes", async () => {
  const bytes = new Uint8Array(600 * 1024);
  storedSize = bytes.length;
  fetchMock.mockImplementation(async () => new Response(new ReadableStream({
    start(controller) {
      controller.enqueue(bytes.subarray(0, 300 * 1024));
      controller.enqueue(bytes.subarray(300 * 1024));
      controller.close();
    },
  }), {
    status: 200,
    headers: { "Content-Length": String(bytes.length) },
  }));
  const response = await options.server.handlers.GET({ params: { token: "1234567" }, request: request() });
  await response.arrayBuffer();
  expect(updates.some((patch) => patch.last_download_status === "downloading" && Number(patch.last_download_bytes) > 0)).toBe(true);
  expect(updates.at(-1)).toMatchObject({ last_download_status: "completed", last_download_bytes: bytes.length });
});

test("a resumed range reports whole-file progress and is not counted as a new download", async () => {
  fetchMock.mockImplementation(async (_url, init) => {
    expect(init?.headers).toEqual({ Range: "bytes=2-" });
    return new Response(new Uint8Array([2, 3]), {
      status: 206,
      headers: { "Content-Length": "2", "Content-Range": "bytes 2-3/4" },
    });
  });
  const response = await options.server.handlers.GET({ params: { token: "1234567" }, request: request("GET", "bytes=2-") });
  expect(response.status).toBe(206);
  expect(response.headers.get("Content-Range")).toBe("bytes 2-3/4");
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([2, 3]));
  expect(updates.at(-1)).toMatchObject({ last_download_status: "completed", last_download_bytes: 4 });
  expect(updates[0]).toMatchObject({ download_count: 0, last_download_bytes: 2 });
  expect(logged).toHaveLength(0);
});

test("a partial range is not falsely marked as a completed file", async () => {
  fetchMock.mockImplementation(async () => new Response(new Uint8Array([1, 2]), {
    status: 206,
    headers: { "Content-Length": "2", "Content-Range": "bytes 1-2/4" },
  }));
  const response = await options.server.handlers.GET({ params: { token: "1234567" }, request: request("GET", "bytes=1-2") });
  await response.arrayBuffer();
  expect(updates.at(-1)).toMatchObject({ last_download_status: "incomplete", last_download_bytes: 3 });
});

test("a Fire TV HEAD probe gets the file size without changing progress", async () => {
  fetchMock.mockImplementation(async () => new Response(null, {
    status: 200,
    headers: { "Content-Length": "4" },
  }));
  const response = await options.server.handlers.HEAD({ params: { token: "1234567" }, request: request("HEAD") });
  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Length")).toBe("4");
  expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("HEAD");
  expect(updates).toHaveLength(0);
  expect(logged).toHaveLength(0);
});
