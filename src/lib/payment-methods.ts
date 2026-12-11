/** Checkout is Square card only: Stripe is not offered to customers or in staff pickers. */
export const STRIPE_CHECKOUT_ENABLED = false;

/** Pay by bank is off while checkout is card only; staff-created bank transfer orders show account details instead. */
export const PAY_BY_BANK_ENABLED = false;

/** A Stripe request is taken by Square while the Stripe checkout is off. */
export function effectiveCardProvider<T extends string>(method: T): T | 'square' {
  return method === 'stripe' && !STRIPE_CHECKOUT_ENABLED ? 'square' : method;
}

export type CardGateway = 'stripe' | 'square';

/**
 * Which gateway takes a card on the secure checkout. While the Stripe checkout
 * is off every order pays on the built-in Square card form, whatever method it was created with.
 */
export function checkoutCardGateway(order: { customer_type?: unknown; manual_pay_method?: unknown }): CardGateway {
  if (!STRIPE_CHECKOUT_ENABLED) return 'square';
  return String(order.customer_type ?? '') === 'manual' && String(order.manual_pay_method ?? '').toLowerCase() === 'square' ? 'square' : 'stripe';
}

export function squareInvoiceChatMessage(amountCents: number, url: string): string {
  return `Here is your Square invoice for £${(amountCents / 100).toFixed(2)} — tap to pay: ${url}`;
}
