import { createServerFn } from "@tanstack/react-start";
import { cryptoCurrencyLabel, cryptoFundsSeen, cryptoPaymentOpen, cryptoUnderpaid, type CryptoCheckout } from "@/lib/crypto-checkout";
import { z } from "zod";
import { unlock } from "@/lib/checkout.server";

/**
 * Inline card payments for the secure checkout page. Gated by the order's
 * unguessable token + password, so it works for signed-out customers too.
 */
const creds = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  // Every order is verified by unlock() using its token and entered password.
  password: z.string().max(64).default(""),
});

const sqBase = () =>
  (process.env.SQUARE_ENVIRONMENT ?? "production").toLowerCase() === "sandbox"
    ? "https://connect.squareupsandbox.com"
    : "https://connect.squareup.com";

async function loadOrder(supabaseAdmin: any, orderId: string) {
  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id,user_id,order_ref,total_cents,paid_at,status,manual_pay_method,customer_type")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) throw new Error("Order not found");
  if (order.paid_at) throw new Error("This order is already paid");
  if (String(order.status) === "cancelled") throw new Error("This order was cancelled");
  if (!order.total_cents || order.total_cents <= 0) throw new Error("Order total must be greater than zero");
  return order;
}

/**
 * Double-payment protection. Before starting any payment we re-check the other
 * methods (a late Stripe/crypto payment may have landed), and refuse to start a
 * new one while another payment is already underway for the same order.
 */
/** Manual orders are paid only by the method staff picked when creating them. */
export function manualLockedMethod(order: { customer_type?: unknown; manual_pay_method?: unknown }): string | null {
  const m = String(order.manual_pay_method ?? "").toLowerCase();
  return String(order.customer_type ?? "") === "manual" && m ? m : null;
}
const GUARD_TO_METHOD: Record<string, string> = { square: "square", stripe: "stripe", nowpayments: "crypto" };

async function guardAgainstDoublePayment(supabaseAdmin: any, orderId: string, method: "square" | "stripe" | "nowpayments", opts: { keepWiseLink?: boolean } = {}) {
  try { await syncStripeSession(supabaseAdmin, orderId); } catch { /* ignore */ }
  try { await syncCryptoPayment(supabaseAdmin, orderId); } catch { /* ignore */ }
  // A Wise bank link for this order: settle it if it was paid, otherwise cancel it before another method starts.
  const wisePay = await import("@/lib/wise-pay.server");
  const wisePaid = await wisePay.syncWiseOrder(supabaseAdmin, orderId).catch(() => ({ paid: false }));
  const { readCheckoutPaymentState } = await import('./checkout-payment-state.server');
  const paymentState = await readCheckoutPaymentState(supabaseAdmin, orderId);
  // Only the same Square attempt may be retried; never open a second bank flow.
  if (paymentState.locked && !(method === 'square' && paymentState.method === 'card')) throw new Error('A payment is awaiting confirmation. Do not pay another way.');
  if (!wisePaid.paid && !opts.keepWiseLink) await wisePay.closeWiseLink(supabaseAdmin, orderId);
  const { cancelUnapprovedGoCardlessCheckout } = await import('./gocardless.server');
  await cancelUnapprovedGoCardlessCheckout(supabaseAdmin, orderId);
  const order = await loadOrder(supabaseAdmin, orderId);
  const locked = manualLockedMethod(order);
  if (locked && GUARD_TO_METHOD[method] !== locked) {
    throw new Error("This order can only be paid using the payment option shown on this page.");
  }
  const { data: link } = await supabaseAdmin.from("order_checkout_links").select("payment_sent_at").eq("order_id", orderId).maybeSingle();
  if (link?.payment_sent_at) {
    throw new Error("You've already told us a bank transfer was sent for this order. Please wait for us to confirm it, or message us in the chat before paying another way.");
  }
  if (method !== 'square') {
    const { data: attempt, error } = await supabaseAdmin.from('order_checkout_links').select('square_attempt_key').eq('order_id', orderId).maybeSingle();
    if (error) throw new Error(error.message);
    if (attempt?.square_attempt_key) throw new Error('A card payment is awaiting confirmation. Do not pay another way.');
  }
  const { data: p } = await supabaseAdmin.from("order_payments").select("provider,status").eq("order_id", orderId).maybeSingle();
  const st = String(p?.status ?? "").toUpperCase();
  if (p && ["COMPLETED", "APPROVED", "FINISHED"].includes(st)) throw new Error("A payment has already been taken for this order.");
  if (p?.provider === "nowpayments" && method !== "nowpayments" && cryptoFundsSeen(st)) {
    throw new Error("A crypto payment for this order is already being processed. Please wait for it to confirm.");
  }
  return order;
}

async function expireOpenStripeSession(supabaseAdmin: any, orderId: string) {
  const { expireUnapprovedStripeCheckout } = await import('./checkout-payment-state.server');
  await expireUnapprovedStripeCheckout(supabaseAdmin, orderId);
}

async function withPaymentLock<T>(supabaseAdmin: any, orderId: string, fn: () => Promise<T>): Promise<T> {
  const { data: got, error } = await supabaseAdmin.rpc("claim_checkout_payment_lock", { p_order: orderId, p_seconds: 90 });
  if (error) throw new Error(error.message);
  if (!got) throw new Error("A payment for this order is already in progress. Please wait a moment and refresh before trying again.");
  try { return await fn(); } finally {
    await supabaseAdmin.rpc("release_checkout_payment_lock", { p_order: orderId });
  }
}

async function markPaid(supabaseAdmin: any, order: any, provider: "Square" | "Stripe" | "NOWPayments", reference: string) {
  const patch: Record<string, string> = { paid_at: new Date().toISOString() };
  if (order.status !== "completed" && order.status !== "cancelled") patch.status = "paid";
  const { error: paidErr } = await supabaseAdmin.from("orders").update(patch).eq("id", order.id).is("paid_at", null);
  if (paidErr) {
    // The card was charged — never hide this. Staff see it in logs; the payment row stays COMPLETED so the order can be repaired.
    console.error(`[checkout] payment taken but order ${order.id} could not be marked paid:`, paidErr.message);
  }
  try {
    const { postOrderPaymentReceivedNotice } = await import("@/lib/order-payment-notice.server");
    await postOrderPaymentReceivedNotice({ orderId: order.id, provider, reference } as any);
  } catch { /* best effort */ }
}

export const checkoutSquareConfig = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.parse(d))
  .handler(async ({ data }) => {
    const u = await unlock(data.token, data.password);
    if (!u) throw new Error("Not authorized");
    const order = await loadOrder(u.supabaseAdmin, u.link.order_id);
    // Square takes every card while it is the checkout gateway; an unresolved attempt may always be checked.
    const { checkoutCardGateway } = await import("@/lib/payment-methods");
    if (checkoutCardGateway(order) !== "square" && !(u.link as { square_attempt_key?: string | null }).square_attempt_key) {
      throw new Error("Card payments for this order are taken another way. Refresh this page and choose Card.");
    }
    const appId = process.env.SQUARE_APPLICATION_ID;
    const locationId = process.env.SQUARE_LOCATION_ID;
    if (!appId || !locationId) throw new Error("Card payments are not configured");
    const env = (process.env.SQUARE_ENVIRONMENT ?? "production").toLowerCase() === "sandbox" ? "sandbox" : "production";
    return { applicationId: appId, locationId, environment: env as "sandbox" | "production", amountCents: Number(order.total_cents) };
  });

/**
 * Square's application and location IDs are public by design (every card form ships them to the
 * browser). Read before the order password so the card entry can be prepared early; no order data.
 */
export const checkoutSquareCardSettings = createServerFn({ method: "GET" }).handler(async () => {
  const applicationId = process.env.SQUARE_APPLICATION_ID;
  const locationId = process.env.SQUARE_LOCATION_ID;
  if (!applicationId || !locationId) return null;
  const environment = (process.env.SQUARE_ENVIRONMENT ?? "production").toLowerCase() === "sandbox" ? "sandbox" as const : "production" as const;
  return { applicationId, locationId, environment };
});

export const checkoutSquareCharge = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.extend({ sourceId: z.string().min(4).max(512) }).parse(d))
  .handler(async ({ data }) => {
    const u = await unlock(data.token, data.password);
    if (!u) throw new Error("Not authorized");
    const { supabaseAdmin, link } = u;
    const token = process.env.SQUARE_ACCESS_TOKEN;
    const locationId = process.env.SQUARE_LOCATION_ID;
    if (!token || !locationId) throw new Error("Card payments are not configured");
    try {
    return await withPaymentLock(supabaseAdmin, link.order_id, async () => {
    const order = await guardAgainstDoublePayment(supabaseAdmin, link.order_id, "square");
    await expireOpenStripeSession(supabaseAdmin, order.id);
    const { retireCheckoutInvoice, takeSquareCheckoutPayment } = await import('@/lib/square-checkout.server');
    await retireCheckoutInvoice(supabaseAdmin, order.id);
    return takeSquareCheckoutPayment(supabaseAdmin, order, data.sourceId, token, locationId, process.env['SQUARE_ENVIRONMENT'] ?? 'production');
    });
    } catch (error) {
      const { readCheckoutPaymentState } = await import('./checkout-payment-state.server');
      const state = await readCheckoutPaymentState(supabaseAdmin, link.order_id).catch(() => ({ locked: true, method: 'card' as const }));
      return { error: error instanceof Error ? error.message : 'Could not confirm payment', submitted: state.locked && state.method === 'card' };
    }
  });

export const checkoutSquareStatus = createServerFn({ method: 'POST' })
  .inputValidator(d => creds.parse(d))
  .handler(async ({ data }) => {
    const u = await unlock(data.token, data.password);
    if (!u) throw new Error('Not authorized');
    const locationId = process.env['SQUARE_LOCATION_ID'];
    if (!locationId) throw new Error('Square is not configured');
    const { syncSquareCheckout } = await import('@/lib/square-checkout.server');
    return syncSquareCheckout(u.supabaseAdmin, u.link.order_id, locationId);
  });

/**
 * Let the customer switch an unpaid order between bank transfer (Wise) and
 * card while it is still awaiting payment. A reported bank transfer or a
 * payment already underway can never be switched.
 */
export const switchCheckoutPayMethod = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.extend({ method: z.enum(["square", "wise", "crypto"]) }).parse(d))
  .handler(async ({ data }) => {
    const u = await unlock(data.token, data.password);
    if (!u) throw new Error("Not authorized");
    const { supabaseAdmin, link } = u;
    return withPaymentLock(supabaseAdmin, link.order_id, async () => {
    const order = await loadOrder(supabaseAdmin, link.order_id);
    if (String(order.manual_pay_method ?? "").toLowerCase() === data.method) return { ok: true as const };
    if (manualLockedMethod(order)) throw new Error("This order can only be paid using the payment option shown on this page.");
    const { readCheckoutPaymentState } = await import('./checkout-payment-state.server');
    if ((await readCheckoutPaymentState(supabaseAdmin, link.order_id)).locked) throw new Error('A payment is awaiting confirmation. Do not pay another way.');
    const { cancelUnapprovedGoCardlessCheckout } = await import('./gocardless.server');
    const { closeWiseLink } = await import('./wise-pay.server');
    // An order has one saved payment, so at most one of these has anything to cancel; checking them together saves seconds.
    const [, , , { data: linkRow }] = await Promise.all([
      expireOpenStripeSession(supabaseAdmin, order.id),
      cancelUnapprovedGoCardlessCheckout(supabaseAdmin, order.id),
      closeWiseLink(supabaseAdmin, order.id),
      supabaseAdmin.from("order_checkout_links").select("payment_sent_at").eq("order_id", link.order_id).maybeSingle(),
    ]);
    if (linkRow?.payment_sent_at) {
      throw new Error("You've already told us a payment was sent for this order. Please wait for us to confirm it, or message us in the chat before paying another way.");
    }
    if (data.method === "wise") {
      if (!order.user_id) throw new Error("Bank transfer isn't available for this order");
      const { data: allowed } = await supabaseAdmin.rpc("can_pay_by_bank_transfer", { _user_id: String(order.user_id) });
      if (!allowed) throw new Error("Bank transfer isn't available for this order");
    }
    const { error } = await supabaseAdmin
      .from("orders")
      .update({ manual_pay_method: data.method })
      .eq("id", order.id)
      .is("paid_at", null);
    if (error) throw new Error("Could not switch the payment method — please try again");
    return { ok: true as const };
    });
  });

/** Payment completion may only return to BM Support's own pages. */
export function isOwnReturnUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && !(u.protocol === "http:" && u.hostname === "localhost")) return false;
    const h = u.hostname.toLowerCase();
    return h === "bmsupport.uk" || h === "www.bmsupport.uk" || h === "localhost" || h.endsWith(".lovable.app");
  } catch { return false; }
}

export const checkoutStripeSession = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.extend({ environment: z.enum(["sandbox", "live"]), returnUrl: z.string().url(), bank: z.boolean().optional(), card: z.boolean().optional() }).parse(d))
  .handler(async ({ data }): Promise<{ clientSecret: string } | { error: string }> => {
    const { createStripeClient, getStripeErrorMessage } = await import("@/lib/stripe.server");
    try {
      const { STRIPE_CHECKOUT_ENABLED } = await import("@/lib/payment-methods");
      if (!STRIPE_CHECKOUT_ENABLED) return { error: "This payment option is no longer available. Refresh this page and pay by card." };
      if (!isOwnReturnUrl(data.returnUrl)) throw new Error("Invalid return address");
      const u = await unlock(data.token, data.password);
      if (!u) throw new Error("Not authorized");
      const { supabaseAdmin, link } = u;
      return await withPaymentLock(supabaseAdmin, link.order_id, async () => {
      const order = await guardAgainstDoublePayment(supabaseAdmin, link.order_id, "stripe");
      await expireOpenStripeSession(supabaseAdmin, order.id);
      const stripe = createStripeClient(data.environment);
      const ref = order.order_ref ?? String(order.id).slice(0, 8);
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        ui_mode: "embedded_page",
        return_url: data.returnUrl,
        ...(data.bank ? { payment_method_types: ["pay_by_bank"] } : data.card ? { payment_method_types: ["card"] } : {}),
        // Card payments finish on the page and return straight to the secure order; bank approvals come back through return_url.
        redirect_on_completion: "if_required",
        line_items: [{ price_data: { currency: "gbp", product_data: { name: `Order ${ref}` }, unit_amount: order.total_cents }, quantity: 1 }],
        // BM Support issues its own invoices/receipts — never ask Stripe to create one.
        invoice_creation: { enabled: false },
        payment_intent_data: { description: `Order ${ref}`, metadata: { order_id: String(order.id) } },
        metadata: { order_id: String(order.id), pay_choice: data.bank ? "bank" : "card", ...(order.user_id ? { user_id: String(order.user_id) } : {}) },
      } as any).catch((e: unknown) => {
        if (data.bank && /pay_by_bank|payment method/i.test((e as Error)?.message ?? "")) {
          throw new Error("Pay by bank isn't available right now — please pay by card.");
        }
        throw e;
      });
      if (!session.client_secret) throw new Error("Stripe did not return a client secret");
      await supabaseAdmin.from("order_payments").upsert({
        order_id: order.id, provider: "stripe", provider_payment_id: session.id, square_payment_id: session.id,
        status: "PENDING", amount_cents: order.total_cents, currency: "GBP", created_by: order.user_id,
      }, { onConflict: "order_id" });
      return { clientSecret: session.client_secret as string };
      });
    } catch (e) {
      const m = (e as Error)?.message ?? "";
      if (/already|in progress|bank transfer|crypto payment|cancelled|Pay by bank/i.test(m)) return { error: m };
      return { error: getStripeErrorMessage(e) };
    }
  });

/** Called by getCheckout: detect a completed inline Stripe session. */
export async function syncStripeSession(supabaseAdmin: any, orderId: string) {
  const { data: p } = await supabaseAdmin.from("order_payments").select("provider,provider_payment_id,status,provider_fee_cents,amount_cents").eq("order_id", orderId).maybeSingle();
  if (!p || p.provider !== "stripe" || !p.provider_payment_id || String(p.provider_payment_id).startsWith("in_")) return;
  const { createStripeClient } = await import("@/lib/stripe.server");
  const primary = (process.env.STRIPE_ENVIRONMENT as "sandbox" | "live") ?? "sandbox";
  for (const env of primary === "live" ? (["live", "sandbox"] as const) : (["sandbox", "live"] as const)) {
    try {
      const s = await createStripeClient(env).checkout.sessions.retrieve(String(p.provider_payment_id));
      if (s.payment_status === "paid") {
        const { data: order } = await supabaseAdmin.from("orders").select("id,total_cents,paid_at").eq("id", orderId).maybeSingle();
        if (order && !order.paid_at && Number(s.amount_total) === Number(order.total_cents)) {
          await supabaseAdmin.from("order_payments").update({ status: "COMPLETED" }).eq("order_id", orderId);
          await markPaid(supabaseAdmin, order, "Stripe", String(s.payment_intent ?? s.id));
        }
        // Record Stripe's fee for profit as soon as the payment is confirmed.
        if (p.provider_fee_cents == null) {
          try {
            const { fetchProviderFee } = await import("@/lib/provider-fees.server");
            const fee = await fetchProviderFee("stripe", String(p.provider_payment_id), env, Number(s.amount_total ?? p.amount_cents));
            if (fee != null) await supabaseAdmin.from("order_payments").update({ provider_fee_cents: fee }).eq("order_id", orderId).is("provider_fee_cents", null);
          } catch { /* fee can be refreshed later from Profit & costs */ }
        }
      }
      return;
    } catch { /* try other environment */ }
  }
}

async function npFetch(path: string, init: RequestInit = {}) {
  const key = process.env.NOWPAYMENTS_API_KEY;
  if (!key) throw new Error("Crypto payments are not configured");
  const res = await fetch(`https://api.nowpayments.io/v1${path}`, {
    ...init,
    headers: { "x-api-key": key, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const body: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.message || "NOWPayments request failed");
  return body;
}

function cryptoView(pay: any): CryptoCheckout {
  const label = cryptoCurrencyLabel(pay?.pay_currency);
  return {
    paymentId: String(pay?.payment_id ?? ""), address: String(pay?.pay_address ?? ""), amount: String(pay?.pay_amount ?? ""),
    currency: label.currency, network: label.network, status: String(pay?.payment_status ?? "waiting").toLowerCase(),
    actuallyPaid: Number(pay?.actually_paid ?? 0), expiresAt: pay?.valid_until ? String(pay.valid_until) : null,
  };
}

/** The order's current crypto payment as the provider reports it, or null when there is none to read. */
async function readCryptoPayment(supabaseAdmin: any, orderId: string): Promise<any | null> {
  if (!process.env.NOWPAYMENTS_API_KEY) return null;
  const { data: p } = await supabaseAdmin.from("order_payments").select("provider,provider_payment_id").eq("order_id", orderId).maybeSingle();
  if (!p || p.provider !== "nowpayments" || !p.provider_payment_id) return null;
  // Older rows hold a hosted-invoice id, which this lookup rejects; the payment callback still settles those.
  const pay = await npFetch(`/payment/${encodeURIComponent(String(p.provider_payment_id))}`).catch(() => null);
  if (!pay?.payment_id || String(pay.order_id ?? "") !== orderId) return null;
  return pay;
}

async function settleCryptoPayment(supabaseAdmin: any, orderId: string, pay: any) {
  const status = String(pay.payment_status ?? "waiting").toLowerCase();
  await supabaseAdmin.from("order_payments").update({ status }).eq("order_id", orderId).eq("provider", "nowpayments");
  if (status !== "finished") return;
  if (cryptoUnderpaid(Number(pay.actually_paid ?? 0), Number(pay.pay_amount ?? 0))) return;
  const { data: order } = await supabaseAdmin.from("orders").select("id,paid_at,status").eq("id", orderId).maybeSingle();
  if (order && !order.paid_at) await markPaid(supabaseAdmin, order, "NOWPayments", String(pay.payment_id ?? ""));
}

/** Create (or reuse) the USDT payment shown inside the secure order page: address, exact amount and status. */
export const checkoutCryptoPayment = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.parse(d))
  .handler(async ({ data }): Promise<{ payment: CryptoCheckout } | { error: string }> => {
    try {
      const u = await unlock(data.token, data.password);
      if (!u) throw new Error("Not authorized");
      const { supabaseAdmin, link } = u;
      return await withPaymentLock(supabaseAdmin, link.order_id, async () => {
      const order = await guardAgainstDoublePayment(supabaseAdmin, link.order_id, "nowpayments");
      await expireOpenStripeSession(supabaseAdmin, order.id);
      const current = await readCryptoPayment(supabaseAdmin, order.id);
      if (current && cryptoPaymentOpen(current.payment_status) && current.pay_address) return { payment: cryptoView(current) };
      const created = await npFetch("/payment", {
        method: "POST",
        body: JSON.stringify({
          price_amount: +(order.total_cents / 100).toFixed(2),
          price_currency: "gbp",
          pay_currency: "usdterc20",
          order_id: order.id,
          order_description: `Order ${order.order_ref ?? String(order.id).slice(0, 8)}`,
          ipn_callback_url: process.env.NOWPAYMENTS_IPN_URL || "https://bmsupport.uk/api/public/hooks/nowpayments",
          is_fee_paid_by_user: false,
        }),
      });
      if (!created?.payment_id || !created?.pay_address || !created?.pay_amount) throw new Error("The crypto payment could not be prepared. Please try again.");
      await supabaseAdmin.from("order_payments").upsert({
        order_id: order.id, provider: "nowpayments", provider_payment_id: String(created.payment_id), square_payment_id: String(created.payment_id),
        status: "waiting", amount_cents: order.total_cents, currency: "GBP", card_brand: "USDT-ERC20",
        receipt_url: null, created_by: order.user_id,
      }, { onConflict: "order_id" });
      return { payment: cryptoView(created) };
      });
    } catch (e) {
      return { error: (e as Error).message };
    }
  });

/** Read the order's crypto payment without creating one, settling the order when it has finished. */
export const checkoutCryptoStatus = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.parse(d))
  .handler(async ({ data }): Promise<{ payment: CryptoCheckout | null }> => {
    const u = await unlock(data.token, data.password);
    if (!u) throw new Error("Not authorized");
    const { supabaseAdmin, link } = u;
    const pay = await readCryptoPayment(supabaseAdmin, link.order_id);
    if (!pay) return { payment: null };
    await settleCryptoPayment(supabaseAdmin, link.order_id, pay);
    return { payment: pay.pay_address ? cryptoView(pay) : null };
  });

/** Called by getCheckout: detect a finished NOWPayments payment. */
export async function syncCryptoPayment(supabaseAdmin: any, orderId: string) {
  const pay = await readCryptoPayment(supabaseAdmin, orderId);
  if (pay) await settleCryptoPayment(supabaseAdmin, orderId, pay);
}

/** Which open-banking provider Pay by bank uses right now (Stripe unless GoCardless is switched on and set up). */
export const checkoutPayByBankProvider = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.parse(d))
  .handler(async ({ data }): Promise<{ provider: "stripe" | "gocardless" | "wise" }> => {
    const u = await unlock(data.token, data.password);
    if (!u) return { provider: "stripe" };
    const { getPayByBankProvider } = await import("@/lib/gocardless.server");
    return { provider: await getPayByBankProvider(u.supabaseAdmin) };
  });

/** GoCardless Instant Bank Pay: returns the bank-approval link. */
export const checkoutGoCardlessBank = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.extend({ returnUrl: z.string().url() }).parse(d))
  .handler(async ({ data }): Promise<{ url: string } | { error: string }> => {
    try {
      const u = await unlock(data.token, data.password);
      if (!u) throw new Error("Not authorized");
      const { supabaseAdmin, link } = u;
      const gcs = await import("@/lib/gocardless.server");
      if ((await gcs.getPayByBankProvider(supabaseAdmin)) !== "gocardless") throw new Error("Pay by bank isn't available right now — please pay by card.");
      return await withPaymentLock(supabaseAdmin, link.order_id, async () => {
        try { await gcs.syncGoCardlessOrder(supabaseAdmin, link.order_id); } catch { /* ignore */ }
        const order = await guardAgainstDoublePayment(supabaseAdmin, link.order_id, "stripe");
        await expireOpenStripeSession(supabaseAdmin, order.id);
        const flow = await gcs.createGoCardlessBankFlow(order, data.returnUrl);
        await supabaseAdmin.from("order_payments").upsert({
          order_id: order.id, provider: "gocardless", provider_payment_id: flow.billingRequestId, square_payment_id: flow.billingRequestId,
          status: "PENDING", amount_cents: order.total_cents, currency: "GBP", created_by: order.user_id,
        }, { onConflict: "order_id" });
        return { url: flow.url };
      });
    } catch (e) {
      const m = (e as Error)?.message ?? "";
      if (/already|in progress|bank transfer|crypto payment|cancelled|Pay by bank/i.test(m)) return { error: m };
      return { error: "Pay by bank couldn't start — please try again or pay by card." };
    }
  });

/** Wise Easy bank transfer: returns this order's own payment link (created automatically, reused while open). */
export const checkoutWiseBank = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.parse(d))
  .handler(async ({ data }): Promise<{ url: string } | { error: string }> => {
    try {
      const u = await unlock(data.token, data.password);
      if (!u) throw new Error("Not authorized");
      const { supabaseAdmin, link } = u;
      const gcs = await import("@/lib/gocardless.server");
      if ((await gcs.getPayByBankProvider(supabaseAdmin)) !== "wise") throw new Error("Pay by bank isn't available right now — please pay by card.");
      return await withPaymentLock(supabaseAdmin, link.order_id, async () => {
        const order = await guardAgainstDoublePayment(supabaseAdmin, link.order_id, "stripe", { keepWiseLink: true });
        await expireOpenStripeSession(supabaseAdmin, order.id);
        const { getOrCreateWiseLink } = await import("@/lib/wise-pay.server");
        return await getOrCreateWiseLink(supabaseAdmin, order);
      });
    } catch (e) {
      const m = (e as Error)?.message ?? "";
      if (/already|in progress|bank transfer|crypto payment|cancelled|Pay by bank/i.test(m)) return { error: m };
      return { error: "Pay by bank couldn't start — please try again or pay by card." };
    }
  });
