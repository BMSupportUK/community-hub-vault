/**
 * Customers can browse either payment method. The choices lock only after
 * card details are submitted or the customer approves their bank payment.
 */
export type PayMethodChoice = "card" | "bank";

/** Choosing a method never commits the order to it. */
export function nextPayChoice(_current: PayMethodChoice, picked: PayMethodChoice): PayMethodChoice {
  return picked;
}

/** Both choices share one submission lock to prevent a second payment attempt. */
export function paymentOptionsDisabled(paymentDetailsSubmitted: boolean): boolean {
  return paymentDetailsSubmitted;
}

const key = (ref: string) => `bm-pay-choice-${ref}`;

export function storePayChoice(ref: string, choice: PayMethodChoice): void {
  try {
    sessionStorage.setItem(key(ref), choice);
  } catch {
    /* storage unavailable — the choice still applies for this visit */
  }
}

export function readStoredPayChoice(ref: string): PayMethodChoice | null {
  try {
    const raw = sessionStorage.getItem(key(ref));
    return raw === "card" || raw === "bank" ? raw : null;
  } catch {
    return null;
  }
}
