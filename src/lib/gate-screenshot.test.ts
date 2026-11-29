import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { gateScreenshotMessage, parseGateScreenshot, screenshotExtension } from "./gate-screenshot";

const path = "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/33333333-3333-4333-8333-333333333333.png";
describe("security gate screenshots", () => {
  test("persists a screenshot with or without a caption", () => {
    assert.deepEqual(parseGateScreenshot(gateScreenshotMessage("Here is the error", path)), { text: "Here is the error", path });
    assert.deepEqual(parseGateScreenshot(gateScreenshotMessage("", path)), { text: "", path });
  });
  test("does not resolve external URLs or traversal as private images", () => {
    assert.equal(parseGateScreenshot("[Screenshot](bm-gate:https://example.com/image.png)").path, null);
    assert.equal(parseGateScreenshot("[Screenshot](bm-gate:../../secret.png)").path, null);
  });
  test("retains ordinary messages unchanged", () => {
    assert.deepEqual(parseGateScreenshot("Hello support"), { text: "Hello support", path: null });
  });
  test("only accepts safe screenshot image types", () => {
    assert.equal(screenshotExtension("image/png"), "png");
    assert.equal(screenshotExtension("image/jpeg"), "jpg");
    assert.equal(screenshotExtension("image/webp"), "webp");
    assert.equal(screenshotExtension("image/svg+xml"), null);
  });
});