import { afterEach, expect, test } from "bun:test";
import { safeGet, safeRemove, safeSet } from "../src/lib/safe-storage";

const original = (globalThis as { window?: unknown }).window;
afterEach(() => { (globalThis as { window?: unknown }).window = original; });

test("a phone that refuses storage never throws, so an order still opens", () => {
  const refuse = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  (globalThis as { window?: unknown }).window = { sessionStorage: refuse, localStorage: refuse };
  expect(safeSet("session", "k", "v")).toBe(false);
  expect(safeGet("session", "k")).toBeNull();
  expect(safeGet("local", "k")).toBeNull();
});

test("working storage still remembers the value for the next order step", () => {
  const data = new Map<string, string>();
  const ok = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } };
  (globalThis as { window?: unknown }).window = { sessionStorage: ok, localStorage: ok };
  expect(safeSet("session", "k", "v")).toBe(true);
  expect(safeGet("session", "k")).toBe("v");
});

test("startup cleanup cannot crash an order when storage methods are refused", () => {
  const refuse = { removeItem() { throw new DOMException("Storage blocked", "SecurityError"); } };
  (globalThis as { window?: unknown }).window = { sessionStorage: refuse, localStorage: refuse };
  expect(safeRemove("session", "bm-stale-chunk-reloaded")).toBe(false);
  expect(safeRemove("local", "k")).toBe(false);
});

test("privacy restrictions that refuse storage access itself never throw", () => {
  (globalThis as { window?: unknown }).window = Object.defineProperties({}, {
    sessionStorage: { get() { throw new DOMException("Storage blocked", "SecurityError"); } },
    localStorage: { get() { throw new DOMException("Storage blocked", "SecurityError"); } },
  });
  expect(safeGet("session", "k")).toBeNull();
  expect(safeSet("session", "k", "v")).toBe(false);
  expect(safeRemove("session", "k")).toBe(false);
  expect(safeRemove("local", "k")).toBe(false);
});

test("startup cleanup removes the marker when storage is available", () => {
  const data = new Map([["bm-stale-chunk-reloaded", "1"]]);
  (globalThis as { window?: unknown }).window = { sessionStorage: { removeItem: (k: string) => data.delete(k) } };
  expect(safeRemove("session", "bm-stale-chunk-reloaded")).toBe(true);
  expect(data.has("bm-stale-chunk-reloaded")).toBe(false);
});
