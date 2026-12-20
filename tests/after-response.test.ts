import { expect, test } from "bun:test";
import { afterResponse, withRequestContext } from "../src/lib/after-response.server";

test("work continues after the reply when the host keeps the request alive", async () => {
  const kept: Promise<unknown>[] = [];
  let ran = false;
  const scheduled = await withRequestContext({ waitUntil: (t: Promise<unknown>) => { kept.push(t); } }, async () => {
    await Promise.resolve(); // context survives awaits inside the handler
    return afterResponse(new Request("http://localhost/"), async () => { ran = true; });
  });
  expect(scheduled).toBe(true);
  await Promise.all(kept);
  expect(kept).toHaveLength(1);
  expect(ran).toBe(true);
});

test("without a host context nothing is scheduled, so callers finish inline", () => {
  let ran = false;
  expect(afterResponse(new Request("http://localhost/"), async () => { ran = true; })).toBe(false);
  expect(ran).toBe(false);
});
