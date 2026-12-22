import { describe, expect, test } from 'bun:test';
import { checkoutSyncPlan } from '../src/lib/checkout-sync-plan';

const base = { paid: false, method: 'square', paymentRow: false, paymentReadFailed: false, cardAttempt: false, invoiceRow: false, invoiceReadFailed: false, squareConfigured: true };

describe('checks an opening order needs', () => {
  test('a new unpaid order with nothing saved opens without any provider check', () => {
    expect(checkoutSyncPlan(base)).toEqual({ square: false, stripe: false, crypto: false, wise: false, invoice: false });
  });
  test('an unresolved card attempt is always checked with Square', () => {
    expect(checkoutSyncPlan({ ...base, cardAttempt: true }).square).toBe(true);
  });
  test('a saved payment is checked with every provider that could own it', () => {
    expect(checkoutSyncPlan({ ...base, paymentRow: true })).toEqual({ square: true, stripe: true, crypto: false, wise: true, invoice: false });
    expect(checkoutSyncPlan({ ...base, method: 'crypto', paymentRow: true })).toEqual({ square: false, stripe: true, crypto: true, wise: true, invoice: false });
  });
  test('an invoice is still checked after the order is paid', () => {
    expect(checkoutSyncPlan({ ...base, paid: true, paymentRow: true, invoiceRow: true })).toEqual({ square: false, stripe: false, crypto: false, wise: false, invoice: true });
  });
  test('a failed read never skips a check', () => {
    expect(checkoutSyncPlan({ ...base, paymentReadFailed: true, invoiceReadFailed: true })).toEqual({ square: true, stripe: true, crypto: false, wise: true, invoice: true });
  });
});
