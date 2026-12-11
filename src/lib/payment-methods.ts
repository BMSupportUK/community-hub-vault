/** Stripe is the default gateway for card and bank payments. */
export const STRIPE_CHECKOUT_ENABLED = true;

/** Kept for callers that predate Stripe's return; the requested provider is used as-is. */
export function effectiveCardProvider<T extends string>(method: T): T | 'square' {
  return method === 'stripe' && !STRIPE_CHECKOUT_ENABLED ? 'square' : method;
}

export type CardGateway = 'stripe' | 'square';

/**
 * Which gateway takes a card on the secure checkout. Square appears only on a
 * manual order where staff picked Square; every other order pays through Stripe.
 */
export function checkoutCardGateway(order: { customer_type?: unknown; manual_pay_method?: unknown }): CardGateway {
  return String(order.customer_type ?? '') === 'manual' && String(order.manual_pay_method ?? '').toLowerCase() === 'square' ? 'square' : 'stripe';
}

export function squareInvoiceChatMessage(amountCents: number, url: string): string {
  return `Here is your Square invoice for £${(amountCents / 100).toFixed(2)} — tap to pay: ${url}`;
}
