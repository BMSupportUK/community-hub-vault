import { afterEach, expect, test } from "bun:test";
import { safeGet, safeSet } from "../src/lib/safe-storage";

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
