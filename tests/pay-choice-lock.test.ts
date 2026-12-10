import { describe, expect, it } from "bun:test";
import { paymentOptionsDisabled, nextPayChoice, readStoredPayChoice, storePayChoice, checkoutPaymentState, cardSubmissionStillPending } from "@/lib/pay-choice-lock";

describe("payment choices lock only after submission", () => {
  it("does not turn a manual card method into a submitted payment", () => {
    expect(checkoutPaymentState({ provider: 'square', status: '' })).toEqual({ locked: false, method: null });
  });
  it("restores an unresolved card attempt after reopening", () => {
    expect(checkoutPaymentState({ cardAttempt: 'saved-attempt', provider: 'square', status: 'PENDING' })).toEqual({ locked: true, method: 'card' });
  });
  it("does not lock merely opening a bank link", () => {
    expect(checkoutPaymentState({ provider: 'gocardless', status: 'PENDING' }).locked).toBe(false);
    expect(checkoutPaymentState({ provider: 'stripe', status: 'PENDING' }).locked).toBe(false);
  });
  it("locks after bank approval", () => {
    expect(checkoutPaymentState({ provider: 'gocardless', status: 'APPROVED' })).toEqual({ locked: true, method: 'bank' });
  });
  it("does not lock invalid card details before submission", () => {
    expect(cardSubmissionStillPending(false, 'Invalid card number')).toBe(false);
  });
  it("releases a definitive card rejection", () => {
    expect(cardSubmissionStillPending(true, 'Square 402: Card declined')).toBe(false);
  });
  it("retains an uncertain charge outcome", () => {
    expect(cardSubmissionStillPending(true, 'Network interrupted')).toBe(true);
    expect(cardSubmissionStillPending(true, 'Square 408: Timeout')).toBe(true);
    expect(cardSubmissionStillPending(true, 'Square 409: Conflict')).toBe(true);
    expect(cardSubmissionStillPending(true, 'Square 429: Retry later')).toBe(true);
  });
  it("releases a cancelled payment without an unresolved attempt", () => {
    expect(checkoutPaymentState({ provider: 'square', status: 'CANCELED' }).locked).toBe(false);
  });
  it("allows switching before payment details are submitted", () => {
    expect(paymentOptionsDisabled(false)).toBe(false);
  });

  it("locks payment options after submission", () => {
    expect(paymentOptionsDisabled(true)).toBe(true);
  });

  it("allows switching from card back to bank while browsing", () => {
    expect(nextPayChoice("bank", "card")).toBe("card");
    expect(nextPayChoice("card", "bank")).toBe("bank");
    expect(nextPayChoice("bank", "bank")).toBe("bank");
  });

  it("remembers the card choice after a refresh, for that order only", () => {
    const store = new Map<string, string>();
    const had = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
    Object.defineProperty(globalThis, "sessionStorage", {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v); },
      },
      configurable: true,
      writable: true,
    });
    try {
      storePayChoice("ABC123", "card");
      expect(readStoredPayChoice("ABC123")).toBe("card");
      storePayChoice("ABC123", "bank");
      expect(readStoredPayChoice("ABC123")).toBe("bank");
      expect(readStoredPayChoice("XYZ789")).toBeNull();
    } finally {
      if (had) Object.defineProperty(globalThis, "sessionStorage", { ...had, configurable: true, writable: true });
      else delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
    }
  });
});
