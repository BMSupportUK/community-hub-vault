/**
 * Which provider payment checks an opening order needs. Each check starts by reading a saved
 * payment, card attempt or invoice and stops when there is none, so skipping it then changes
 * nothing except the seconds it took. A failed read never skips a check.
 */
export function checkoutSyncPlan(o: {
  paid: boolean; method: string; paymentRow: boolean; paymentReadFailed: boolean; cardAttempt: boolean;
  invoiceRow: boolean; invoiceReadFailed: boolean; squareConfigured: boolean;
}) {
  const payment = o.paymentRow || o.paymentReadFailed;
  return {
    square: !o.paid && ['square', 'stripe', ''].includes(o.method) && o.squareConfigured && (payment || o.cardAttempt),
    stripe: !o.paid && payment,
    crypto: !o.paid && o.method === 'crypto' && payment,
    wise: !o.paid && payment,
    invoice: o.invoiceRow || o.invoiceReadFailed,
  };
}
