// @ts-nocheck
import { expect, test } from "bun:test";
import { panelError, rowHasEmail } from "./provider-panel.server";
test("ignores the renew form's built-in IP and user-agent toasts", () => {
  const html = `$.toast("Please enter a valid IP address."); $.toast("Please enter a user-agent.");`;
  expect(panelError(html)).toBeNull();
});
test("still reports a real panel message", () => {
  expect(panelError(`$.toast("Please enter a valid IP address."); $.toast("Not enough credits")`)).toBe("Not enough credits");
});
test("ignores the form's built-in package warning so the real reason shows", () => {
  const warn = `$.toast("Could not find user's current package. YOU WILL NOT BE ABLE TO RE-ADD BOUQUETS IF YOU REMOVE THEM!");`;
  expect(panelError(warn)).toBeNull();
  expect(panelError(warn + ` $.toast("Not enough credits")`)).toBe("Not enough credits");
});
test("spots an email already on a panel line, not a longer one that ends the same", () => {
  expect(rowHasEmail(["1", "<strong>Abc</strong>", "John@Gmail.com"], "john@gmail.com")).toBe(true);
  expect(rowHasEmail(["1", "x", "bigjohn@gmail.com"], "john@gmail.com")).toBe(false);
  expect(rowHasEmail(["1", "x", ""], "")).toBe(false);
});
