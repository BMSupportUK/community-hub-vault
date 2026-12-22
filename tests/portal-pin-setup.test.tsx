import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { portalPinNeedsSetup } from "../src/lib/portal-pin-setup";
import { ServiceCredentialsPinSetup } from "../src/components/app/ServiceCredentialsPinSetup";

test("a customer with no PIN row sees first-time setup", () => {
  expect(portalPinNeedsSetup(null)).toBe(true);
  expect(renderToStaticMarkup(<ServiceCredentialsPinSetup needsSetup={portalPinNeedsSetup(null)} />)).not.toBe("");
});
test("an existing or temporary PIN never shows first-time setup", () => {
  const needsSetup = portalPinNeedsSetup({ pin_hash: "stored-hash" });
  expect(needsSetup).toBe(false);
  expect(renderToStaticMarkup(<ServiceCredentialsPinSetup needsSetup={needsSetup} />)).toBe("");
});
test("a cleared PIN needs setup again", () => {
  expect(portalPinNeedsSetup({ pin_hash: null })).toBe(true);
});