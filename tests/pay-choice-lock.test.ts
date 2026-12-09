import { describe, expect, it } from "bun:test";
import { paymentOptionsDisabled, nextPayChoice, readStoredPayChoice, storePayChoice } from "@/lib/pay-choice-lock";

describe("payment choices lock only after submission", () => {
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
