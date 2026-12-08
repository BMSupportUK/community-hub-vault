import { describe, expect, it } from "bun:test";
import { resolvePayByBankProvider } from "@/lib/gocardless";
import { profitPaymentGroup } from "@/lib/profit-payment-groups";
import { WISE_PAY_METHODS, wisePayReference, wisePayState } from "@/lib/wise-pay";

const link = "https://wise.com/pay/r/abc";
describe("Wise Easy bank transfer links (one per order)", () => {
  it("offers Easy bank transfer only, never manual domestic or international transfers", () => {
    expect([...WISE_PAY_METHODS]).toEqual(["PISP"]);
  });
  it("puts the order number on the link so the paid order is identified", () => {
    expect(wisePayReference({ id: "b54242bb-5c2f-4229-bb3f-6a53bb356d1c", order_ref: "BM-849826" })).toBe("BM849826");
    expect(wisePayReference({ id: "b54242bb-5c2f-4229-bb3f-6a53bb356d1c", order_ref: null })).toBe("B54242BB");
  });
  it("marks paid only when Wise completed the link for the exact order total in pounds", () => {
    expect(wisePayState({ status: "COMPLETED", link, amount: { value: 65, currency: "GBP" } }, 6500)).toBe("paid");
    expect(wisePayState({ status: "COMPLETED", link, amount: { value: 64.99, currency: "GBP" } }, 6500)).toBe("stale");
    expect(wisePayState({ status: "COMPLETED", link, amount: { value: 65, currency: "EUR" } }, 6500)).toBe("stale");
    expect(wisePayState({ status: "PUBLISHED", link, amount: { value: 65, currency: "GBP" } }, 6500)).toBe("open");
  });
  it("replaces a link whose amount no longer matches and treats expired or cancelled links as dead", () => {
    expect(wisePayState({ status: "PUBLISHED", link, amount: { value: 60, currency: "GBP" } }, 6500)).toBe("stale");
    expect(wisePayState({ status: "EXPIRED", link, amount: { value: 65, currency: "GBP" } }, 6500)).toBe("dead");
    expect(wisePayState({ status: "INVALIDATED", link, amount: { value: 65, currency: "GBP" } }, 6500)).toBe("dead");
  });
  it("uses Wise only when chosen and its access is saved, otherwise Stripe", () => {
    expect(resolvePayByBankProvider({ provider: "wise" }, false, true)).toBe("wise");
    expect(resolvePayByBankProvider({ provider: "wise" }, true, false)).toBe("stripe");
    expect(resolvePayByBankProvider(null, true, true)).toBe("stripe");
  });
  it("counts Wise link payments as Open Banking, separate from manual Wise transfers", () => {
    expect(profitPaymentGroup("wise_pay")).toBe("open_banking");
    expect(profitPaymentGroup("wise")).toBe("wise");
  });
});
