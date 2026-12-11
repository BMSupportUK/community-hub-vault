import { checkoutPaymentState, type CheckoutPaymentState } from './pay-choice-lock';
import { lookupAcrossStripeEnvironments } from './stripe-payment-lookup';

/** Token/password callers and server guards use the same read-only status. */
export async function readCheckoutPaymentState(db: any, orderId: string): Promise<CheckoutPaymentState> {
  const { data: order, error: orderError } = await db.from('orders').select('paid_at,completed_at,status').eq('id', orderId).maybeSingle();
  if (orderError || !order) throw new Error('Could not check payment status');
  if (order.paid_at || order.completed_at || order.status === 'cancelled') return { locked: false, method: null };
  const [{ data: link, error: linkError }, { data: pay, error: payError }, { data: invoice, error: invoiceError }] = await Promise.all([
    db.from('order_checkout_links').select('square_attempt_key,payment_sent_at').eq('order_id', orderId).maybeSingle(),
    db.from('order_payments').select('provider,provider_payment_id,status').eq('order_id', orderId).maybeSingle(),
    db.from('order_invoices').select('status').eq('order_id', orderId).maybeSingle(),
  ]);
  if (linkError || payError || invoiceError) throw new Error('Could not check payment status');
  const state = checkoutPaymentState({ cardAttempt: link?.square_attempt_key, paymentSent: link?.payment_sent_at, provider: pay?.provider, status: pay?.status });
  if (state.locked) return state;
  if (['payment_pending', 'partially_paid', 'paid'].includes(String(invoice?.status ?? '').toLowerCase())) return { locked: true, method: null };
  if (!pay?.provider_payment_id || ['FAILED', 'CANCELED', 'CANCELLED', 'EXPIRED', 'REFUNDED'].includes(String(pay.status).toUpperCase())) return state;
  // PENDING bank rows describe an opened link, not approval. Verify the provider.
  try {
    if (pay.provider === 'stripe') {
      const { createStripeClient } = await import('./stripe.server');
      const ref = String(pay.provider_payment_id);
      if (!ref.startsWith('cs_')) return { locked: true, method: 'bank' };
      const session = await lookupAcrossStripeEnvironments(ref, process.env['STRIPE_ENVIRONMENT'], env => createStripeClient(env).checkout.sessions.retrieve(ref, { expand: ['payment_intent'] }));
      if (session.metadata?.['order_id'] !== orderId) return { locked: true, method: 'bank' };
      const intent = typeof session.payment_intent === 'object' ? session.payment_intent : null;
      // Stripe takes both cards and bank payments; keep the tab the customer actually used.
      return { locked: session.payment_status === 'paid' || session.status === 'complete' || ['processing', 'succeeded', 'requires_capture'].includes(intent?.status ?? ''), method: session.metadata?.['pay_choice'] === 'card' ? 'card' : 'bank' };
    }
    if (pay.provider === 'gocardless') {
      const { goCardlessCheckoutApproved } = await import('./gocardless.server');
      return { locked: await goCardlessCheckoutApproved(String(pay.provider_payment_id)), method: 'bank' };
    }
    if (pay.provider === 'wise_pay') {
      const { wiseCheckoutApproved } = await import('./wise-pay.server');
      return { locked: await wiseCheckoutApproved(String(pay.provider_payment_id)), method: 'bank' };
    }
  } catch {
    // An unavailable provider must not make a potentially approved link repayable.
    return { locked: true, method: 'bank' };
  }
  return state;
}

/** Expiry races with approval; failed expiry never permits another charge. */
export async function expireUnapprovedStripeCheckout(db: any, orderId: string) {
  const { data: pay, error } = await db.from('order_payments').select('provider,provider_payment_id').eq('order_id', orderId).maybeSingle();
  if (error) throw new Error(error.message);
  if (pay?.provider !== 'stripe' || !String(pay.provider_payment_id ?? '').startsWith('cs_')) return;
  const { createStripeClient } = await import('./stripe.server');
  await lookupAcrossStripeEnvironments(String(pay.provider_payment_id), process.env['STRIPE_ENVIRONMENT'], async env => {
    const stripe = createStripeClient(env);
    const session = await stripe.checkout.sessions.retrieve(String(pay.provider_payment_id), { expand: ['payment_intent'] });
    const intent = typeof session.payment_intent === 'object' ? session.payment_intent : null;
    if (session.payment_status === 'paid' || session.status === 'complete' || ['processing', 'succeeded', 'requires_capture'].includes(intent?.status ?? '')) throw new Error('A payment is awaiting confirmation. Do not pay another way.');
    if (session.status === 'open') {
      const cancelled = await stripe.checkout.sessions.expire(session.id);
      if (cancelled.status !== 'expired') throw new Error('Could not cancel the previous bank payment. Do not pay another way.');
    } else if (session.status !== 'expired') throw new Error('Could not check the previous bank payment. Do not pay another way.');
    return true;
  });
}