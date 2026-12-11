import { test, expect } from "bun:test";
import { STRIPE_CHECKOUT_ENABLED, checkoutCardGateway, effectiveCardProvider, squareInvoiceChatMessage } from "../src/lib/payment-methods";
test("Stripe is the default gateway and is never rerouted to Square", () => {
  expect(STRIPE_CHECKOUT_ENABLED).toBe(true);
  expect(effectiveCardProvider("stripe")).toBe("stripe");
  expect(effectiveCardProvider("square")).toBe("square");
  expect(effectiveCardProvider("crypto")).toBe("crypto");
});
test("Square takes cards only on a manual order where staff picked Square", () => {
  expect(checkoutCardGateway({ customer_type: "manual", manual_pay_method: "square" })).toBe("square");
  expect(checkoutCardGateway({ customer_type: "manual", manual_pay_method: "stripe" })).toBe("stripe");
  expect(checkoutCardGateway({ customer_type: "existing", manual_pay_method: "square" })).toBe("stripe");
  expect(checkoutCardGateway({ customer_type: "new", manual_pay_method: null })).toBe("stripe");
  expect(checkoutCardGateway({})).toBe("stripe");
});
test("Square invoice chat message carries amount and link", () => {
  expect(squareInvoiceChatMessage(6500, "https://sq.example/x")).toBe("Here is your Square invoice for £65.00 — tap to pay: https://sq.example/x");
});
