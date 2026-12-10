import { expect, test } from 'bun:test';
import { cancelUnapprovedGoCardlessCheckout } from '../src/lib/gocardless.server';
import { closeWiseLink } from '../src/lib/wise-pay.server';

function database(provider: string, reference: string) {
  let status = 'PENDING';
  return { status: () => status, from: () => {
    const chain: any = { select: () => chain, eq: () => chain,
      maybeSingle: async () => ({ data: { provider, provider_payment_id: reference, status }, error: null }),
      update: (patch: { status: string }) => { status = patch.status; return chain; },
      then: (resolve: (value: unknown) => void) => resolve({ error: null }),
    };
    return chain;
  } };
}

test('GoCardless cancellation must be confirmed before another method can pay', async () => {
  const previousFetch = globalThis.fetch;
  const previousToken = process.env['GOCARDLESS_ACCESS_TOKEN_LIVE'];
  process.env['GOCARDLESS_ACCESS_TOKEN_LIVE'] = 'test-only';
  let cancelled = false;
  globalThis.fetch = (async (_input, init) => {
    if (init?.method === 'POST') cancelled = true;
    return Response.json({ billing_requests: { status: cancelled ? 'cancelled' : 'pending', links: {} } });
  }) as typeof fetch;
  try {
    const db = database('gocardless', 'BRQTEST');
    await cancelUnapprovedGoCardlessCheckout(db, 'order-1');
    expect(cancelled).toBe(true);
    expect(db.status()).toBe('CANCELLED');
  } finally {
    globalThis.fetch = previousFetch;
    if (previousToken === undefined) delete process.env['GOCARDLESS_ACCESS_TOKEN_LIVE']; else process.env['GOCARDLESS_ACCESS_TOKEN_LIVE'] = previousToken;
  }
});

test('GoCardless approval prevents cancellation and another payment', async () => {
  const previousFetch = globalThis.fetch;
  const previousToken = process.env['GOCARDLESS_ACCESS_TOKEN_LIVE'];
  process.env['GOCARDLESS_ACCESS_TOKEN_LIVE'] = 'test-only';
  let mutations = 0;
  globalThis.fetch = (async (_input, init) => {
    if (init?.method === 'POST') mutations++;
    return Response.json({ billing_requests: { status: 'fulfilled', links: { payment_request_payment: 'PMTEST' } } });
  }) as typeof fetch;
  try {
    await expect(cancelUnapprovedGoCardlessCheckout(database('gocardless', 'BRQTEST'), 'order-1')).rejects.toThrow('awaiting confirmation');
    expect(mutations).toBe(0);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousToken === undefined) delete process.env['GOCARDLESS_ACCESS_TOKEN_LIVE']; else process.env['GOCARDLESS_ACCESS_TOKEN_LIVE'] = previousToken;
  }
});

test('Wise cancellation failure cannot permit another payment', async () => {
  const previousFetch = globalThis.fetch;
  const previousToken = process.env['WISE_API_TOKEN'];
  process.env['WISE_API_TOKEN'] = 'test-only';
  globalThis.fetch = (async (input) => {
    const path = String(input);
    if (path.endsWith('/v2/profiles')) return Response.json([{ id: 1, type: 'BUSINESS' }]);
    if (path.includes('/balances')) return Response.json([{ id: 2, currency: 'GBP' }]);
    if (path.endsWith('/status')) throw new Error('Cancellation interrupted');
    return Response.json({ status: 'PUBLISHED' });
  }) as typeof fetch;
  try {
    await expect(closeWiseLink(database('wise_pay', 'request-test'), 'order-1')).rejects.toThrow('Cancellation interrupted');
  } finally {
    globalThis.fetch = previousFetch;
    if (previousToken === undefined) delete process.env['WISE_API_TOKEN']; else process.env['WISE_API_TOKEN'] = previousToken;
  }
});