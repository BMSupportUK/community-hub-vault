/**
 * Customers can browse either payment method. The choices lock only after
 * card details are submitted or the customer approves their bank payment.
 */
export type PayMethodChoice = "card" | "bank";

/** Availability restrictions are deliberately not part of submission state. */
export type CheckoutPaymentState = { locked: boolean; method: PayMethodChoice | null };

export function checkoutPaymentState(input: { cardAttempt?: unknown; paymentSent?: unknown; provider?: string | null; status?: string | null }): CheckoutPaymentState {
  if (input.cardAttempt) return { locked: true, method: "card" };
  if (input.paymentSent) return { locked: true, method: "bank" };
  const status = String(input.status ?? "").toUpperCase();
  if (["FAILED", "CANCELED", "CANCELLED", "EXPIRED", "REFUNDED", "VOID"].includes(status)) return { locked: false, method: null };
  const provider = input.provider;
  if (provider === "square" && ["PENDING", "APPROVED", "COMPLETED", "CONFIRMATION_PENDING"].includes(status)) return { locked: true, method: "card" };
  if (["stripe", "gocardless", "wise_pay"].includes(provider ?? "") && ["APPROVED", "PROCESSING", "COMPLETED", "CONFIRMED", "PAID_OUT", "FULFILLED"].includes(status)) return { locked: true, method: "bank" };
  if (provider === "nowpayments" && ["CONFIRMING", "CONFIRMED", "SENDING", "PARTIALLY_PAID", "FINISHED"].includes(status)) return { locked: true, method: null };
  return { locked: false, method: null };
}

/** Unknown charge outcomes stay locked; only a verified rejection releases them. */
export function cardSubmissionStillPending(chargeStarted: boolean, message: string): boolean {
  if (!chargeStarted) return false;
  const match = /Square (\d{3}):/.exec(message);
  const status = match?.[1] ? Number(match[1]) : 0;
  return !(status >= 400 && status < 500 && ![408, 409, 429].includes(status));
}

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
