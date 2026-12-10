import { afterEach, expect, mock, test } from 'bun:test';

let stripe: any = { status: 'open', payment_status: 'unpaid', metadata: { order_id: 'order-1' }, payment_intent: null };
let bankApproved = false;
let providerFails = false;
mock.module('../src/lib/stripe.server', () => ({ createStripeClient: () => ({ checkout: { sessions: { retrieve: async () => {
  if (providerFails) throw new Error('Provider unavailable');
  return stripe;
} } } }) }));
mock.module('../src/lib/gocardless.server', () => ({ goCardlessCheckoutApproved: async () => {
  if (providerFails) throw new Error('Provider unavailable');
  return bankApproved;
} }));
mock.module('../src/lib/wise-pay.server', () => ({ wiseCheckoutApproved: async () => {
  if (providerFails) throw new Error('Provider unavailable');
  return bankApproved;
} }));
const { readCheckoutPaymentState } = await import('../src/lib/checkout-payment-state.server');

afterEach(() => {
  stripe = { status: 'open', payment_status: 'unpaid', metadata: { order_id: 'order-1' }, payment_intent: null };
  bankApproved = false; providerFails = false;
});
function database(pay: any = null, link: any = {}, order: any = { paid_at: null, completed_at: null, status: 'pending' }, failingTable = '') {
  const reads: string[] = [];
  return { reads, from(table: string) {
    reads.push(table);
    const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: table === 'orders' ? order : table === 'order_checkout_links' ? link : table === 'order_payments' ? pay : null, error: table === failingTable ? { message: 'Read failed' } : null }) };
    return chain;
  } };
}
test('an unpaid manual Square order is not a payment submission', async () => {
  const db = database(null, {}, { paid_at: null, completed_at: null, status: 'pending', customer_type: 'manual', manual_pay_method: 'square' });
  expect(await readCheckoutPaymentState(db, 'order-1')).toEqual({ locked: false, method: null });
});
test('saved Square attempt restores the card lock', async () => {
  expect(await readCheckoutPaymentState(database(null, { square_attempt_key: 'attempt-1' }), 'order-1')).toEqual({ locked: true, method: 'card' });
});
test('an open Stripe bank session remains switchable', async () => {
  expect((await readCheckoutPaymentState(database({ provider: 'stripe', provider_payment_id: 'cs_test_1', status: 'PENDING' }), 'order-1')).locked).toBe(false);
});
test('Stripe processing locks after approval even while its session is open', async () => {
  stripe.payment_intent = { status: 'processing' };
  expect(await readCheckoutPaymentState(database({ provider: 'stripe', provider_payment_id: 'cs_test_1', status: 'PENDING' }), 'order-1')).toEqual({ locked: true, method: 'bank' });
});
test('GoCardless browsing remains switchable', async () => {
  expect((await readCheckoutPaymentState(database({ provider: 'gocardless', provider_payment_id: 'BRQ1', status: 'PENDING' }), 'order-1')).locked).toBe(false);
});
test('GoCardless approval restores the bank lock', async () => {
  bankApproved = true;
  expect(await readCheckoutPaymentState(database({ provider: 'gocardless', provider_payment_id: 'BRQ1', status: 'PENDING' }), 'order-1')).toEqual({ locked: true, method: 'bank' });
});
test('Wise browsing remains switchable', async () => {
  expect((await readCheckoutPaymentState(database({ provider: 'wise_pay', provider_payment_id: 'request-1', status: 'PENDING' }), 'order-1')).locked).toBe(false);
});
test('unavailable bank approval check cannot release the lock', async () => {
  providerFails = true;
  expect((await readCheckoutPaymentState(database({ provider: 'gocardless', provider_payment_id: 'BRQ1', status: 'PENDING' }), 'order-1')).locked).toBe(true);
});
test('failed status reads cannot make another payment available', async () => {
  await expect(readCheckoutPaymentState(database(null, {}, undefined, 'order_checkout_links'), 'order-1')).rejects.toThrow('Could not check payment status');
});
test('settled orders are not inspected or changed by the lock read', async () => {
  const db = database(null, {}, { paid_at: '2026-12-10T10:00:00Z', completed_at: null, status: 'paid' });
  expect(await readCheckoutPaymentState(db, 'order-1')).toEqual({ locked: false, method: null });
  expect(db.reads).toEqual(['orders']);
});