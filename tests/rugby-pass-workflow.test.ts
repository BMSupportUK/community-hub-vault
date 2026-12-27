import { beforeEach, expect, mock, test } from "bun:test";

const publish = mock(async (_id: string) => ({ imported: 1, needsReview: false }));
mock.module("../src/lib/rugby-pass-import.server", () => ({ publishRugbyPassPost: publish }));
const { rugbyPassImport } = await import("../src/lib/workflows/rugby-pass-import");
beforeEach(() => publish.mockClear());
function run(input: unknown) {
  const context = { input, step: async (_id: string, callback: () => Promise<unknown>) => callback() };
  return rugbyPassImport.handler(context as Parameters<typeof rugbyPassImport.handler>[0]);
}
test("workflow avoids unsupported schema serialization while validating the post ID inside its step", async () => {
  expect(rugbyPassImport.inputSchema).toBeUndefined();
  const id = "cedc8701-472e-4e60-87a6-62af17eb2e4f";
  expect(await run({ id })).toEqual({ imported: 1, needsReview: false });
  expect(publish).toHaveBeenCalledWith(id);
});
test("invalid workflow input never reaches the publishing helper", async () => {
  await expect(run({ id: "not-a-post-id" })).rejects.toThrow();
  await expect(run({})).rejects.toThrow();
  expect(publish).not.toHaveBeenCalled();
});