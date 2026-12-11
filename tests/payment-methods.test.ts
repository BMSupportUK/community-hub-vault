import { test, expect } from "bun:test";
import { PAY_BY_BANK_ENABLED, STRIPE_CHECKOUT_ENABLED, checkoutCardGateway, effectiveCardProvider, squareInvoiceChatMessage } from "../src/lib/payment-methods";
test("Checkout is Square card only: Stripe and Pay by bank are off", () => {
  expect(STRIPE_CHECKOUT_ENABLED).toBe(false);
  expect(PAY_BY_BANK_ENABLED).toBe(false);
  expect(effectiveCardProvider("stripe")).toBe("square");
  expect(effectiveCardProvider("square")).toBe("square");
  expect(effectiveCardProvider("crypto")).toBe("crypto");
});
test("Square takes the card on every order, including ones created as Stripe", () => {
  expect(checkoutCardGateway({ customer_type: "manual", manual_pay_method: "square" })).toBe("square");
  expect(checkoutCardGateway({ customer_type: "manual", manual_pay_method: "stripe" })).toBe("square");
  expect(checkoutCardGateway({ customer_type: "existing", manual_pay_method: "square" })).toBe("square");
  expect(checkoutCardGateway({ customer_type: "new", manual_pay_method: null })).toBe("square");
  expect(checkoutCardGateway({})).toBe("square");
});
test("Square invoice chat message carries amount and link", () => {
  expect(squareInvoiceChatMessage(6500, "https://sq.example/x")).toBe("Here is your Square invoice for £65.00 — tap to pay: https://sq.example/x");
});
