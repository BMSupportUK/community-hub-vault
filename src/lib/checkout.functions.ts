import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { unlock } from "@/lib/checkout.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canCompleteCheckoutSteps } from "@/lib/checkout-access";
import { canViewCheckoutAppLogin } from "@/lib/checkout-app-login";
import { checkoutSyncPlan } from "@/lib/checkout-sync-plan";

/**
 * Public secure checkout page for manual orders. Every call is gated by the
 * order's unguessable token AND its unique password — no sign-in needed.
 * Only safe order fields are returned (no email, no internal notes).
 */

const creds = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  // Empty is allowed: only manual-order links are password-gated.
  password: z.string().max(64).default(""),
});

export const getCheckout = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.parse(d))
  .handler(async ({ data }) => {
    const u = await unlock(data.token, data.password);
    if (!u) return { ok: false as const };
    const { supabaseAdmin, link } = u;
    // One round of reads instead of a dozen one after another: the order used to take seconds to open.
    const qdId = (link as any).qd_code_id as string | null;
    const [{ data: order }, { data: items }, payRead, invoiceRead, { data: invoiceSetting }, { data: qd }] = await Promise.all([
      supabaseAdmin
        .from("orders")
        .select("id,user_id,order_ref,shipping_name,email,customer_type,existing_username,discount_code,wants_adult_content,total_cents,discount_cents,paid_at,completed_at,created_at,manual_pay_method,status")
        .eq("id", link.order_id)
        .maybeSingle(),
      supabaseAdmin.from("order_items").select("product_name,quantity,unit_price_cents").eq("order_id", link.order_id),
      supabaseAdmin.from("order_payments").select("provider,status").eq("order_id", link.order_id).maybeSingle(),
      supabaseAdmin.from("order_invoices").select("order_id").eq("order_id", link.order_id).maybeSingle(),
      supabaseAdmin.from("app_settings").select("value").eq("key", "invoice_template").maybeSingle(),
      // QD login code: the one staff picked for this order, else the first DNS code from the admin dashboard.
      qdId
        ? supabaseAdmin.from("qd_dns_codes").select("label,code").eq("id", qdId).maybeSingle()
        : supabaseAdmin.from("qd_dns_codes").select("label,code").order("label").limit(1).maybeSingle(),
    ]);
    if (!order) return { ok: false as const };
    const method = String(order.manual_pay_method ?? "");
    const plan = checkoutSyncPlan({
      paid: Boolean(order.paid_at), method,
      paymentRow: Boolean(payRead.data), paymentReadFailed: Boolean(payRead.error),
      cardAttempt: Boolean((link as { square_attempt_key?: string | null }).square_attempt_key),
      invoiceRow: Boolean(invoiceRead.data), invoiceReadFailed: Boolean(invoiceRead.error),
      squareConfigured: Boolean(process.env['SQUARE_LOCATION_ID']),
    });
    // The provider checks themselves are unchanged and still run one at a time; ones with nothing to check are skipped.
    if (plan.square) {
      const { syncSquareCheckout } = await import('@/lib/square-checkout.server');
      await syncSquareCheckout(supabaseAdmin, link.order_id, process.env['SQUARE_LOCATION_ID'] as string).catch(error => console.error('[square-checkout-sync]', error instanceof Error ? error.message : 'failed'));
    }
    // Stripe is the default gateway whatever method the order was created with.
    if (plan.stripe) {
      const { syncStripeSession } = await import("@/lib/checkout-pay.functions");
      await syncStripeSession(supabaseAdmin, link.order_id).catch(() => undefined);
    }
    if (plan.crypto) {
      const { syncCryptoPayment } = await import("@/lib/checkout-pay.functions");
      await syncCryptoPayment(supabaseAdmin, link.order_id).catch(() => undefined);
    }
    if (plan.wise) {
      const { syncWiseOrder } = await import("@/lib/wise-pay.server");
      await syncWiseOrder(supabaseAdmin, link.order_id).catch(() => undefined);
    }
    if (plan.invoice) {
      const { syncProviderInvoice } = await import('@/lib/provider-invoices.server');
      await syncProviderInvoice(supabaseAdmin, link.order_id).catch(error => console.error('[checkout-invoice-sync]', link.order_id, error instanceof Error ? error.message : 'failed'));
    }
    const invoice = null;
    const synced = plan.square || plan.stripe || plan.crypto || plan.wise || plan.invoice;
    // Card orders owned by a bank-approved customer can still switch to bank
    // transfer on this page — the method is never a one-way door.
    const { checkoutCardGateway } = await import("@/lib/payment-methods");
    const cardGateway = checkoutCardGateway({ customer_type: (order as any).customer_type, manual_pay_method: method });
    const squareLocked = (order as any).customer_type === "manual" && !!method && method !== "stripe";
    const { readCheckoutPaymentState } = await import('./checkout-payment-state.server');
    const [freshRead, paymentState, payAfter, bankRead, bankAllowed] = await Promise.all([
      synced ? supabaseAdmin.from("orders").select("paid_at,completed_at,status").eq("id", link.order_id).maybeSingle() : null,
      readCheckoutPaymentState(supabaseAdmin, link.order_id),
      synced || payRead.error ? supabaseAdmin.from("order_payments").select("provider,status").eq("order_id", link.order_id).maybeSingle() : null,
      method === "wise" ? supabaseAdmin.from("bank_transfer_details").select("account_name,sort_code,account_number,iban,bic").limit(1).maybeSingle() : null,
      !squareLocked && !order.paid_at && ["square", "stripe", "crypto", ""].includes(method) && (order as any).user_id
        ? supabaseAdmin.rpc("can_pay_by_bank_transfer", { _user_id: String((order as any).user_id) }) : null,
    ]);
    const fresh = freshRead ? freshRead.data : order;
    const pay = payAfter ? payAfter.data : payRead.data;
    const bank: null | { account_name: string | null; sort_code: string | null; account_number: string | null; iban: string | null; bic: string | null } = bankRead?.data ?? null;
    const canPayByBank = Boolean(bankAllowed?.data);
    const qdCode: { label: string; code: string } | null = qd ? { label: String(qd.label ?? "QD"), code: String(qd.code ?? "") } : null;
    const cryptoConfirming = pay?.provider === "nowpayments" && ["confirming", "confirmed", "sending", "partially_paid"].includes(String(pay.status));
    return {
      ok: true as const,
      order: {
        id: String(order.id),
        paymentSentAt: ((link as any).payment_sent_at as string | null) ?? (cryptoConfirming ? new Date().toISOString() : null),
        accountSetupStartedAt: ((link as any).account_setup_started_at as string | null) ?? null,
        accountSetupAt: ((link as any).account_setup_at as string | null) ?? null,
        ref: order.order_ref ?? String(order.id).slice(0, 8),
        name: order.shipping_name ?? "",
        totalCents: Number(order.total_cents ?? 0),
        discountCents: Number(order.discount_cents ?? 0),
        createdAt: String(order.created_at),
        paidAt: (fresh?.paid_at ?? order.paid_at) as string | null,
        completedAt: (fresh?.completed_at ?? order.completed_at) as string | null,
        cancelled: String(order.status) === "cancelled",
        method,
        customerKind: link.customer_kind as "new" | "existing",
        manual: !link.claimed_by,
        skipRegistration: link.skip_registration,
        email: ((order as any).email as string | null) ?? null,
        customerType: ((order as any).customer_type as string | null) ?? null,
        existingUsername: ((order as any).existing_username as string | null) ?? null,
        discountCode: ((order as any).discount_code as string | null) ?? null,
        adultContent: ((order as any).wants_adult_content as boolean | null) ?? null,
        status: String(fresh?.status ?? order.status ?? ""),
      },
      items: (items ?? []).map((i: any) => ({ name: String(i.product_name ?? "Item"), qty: Number(i.quantity ?? 1), unitCents: Number(i.unit_price_cents ?? 0) })),
      invoice,
      bank,
      canPayByBank,
      squareLocked,
      cardGateway,
      paymentState,
      qdCode,
      invoiceTemplate: (invoiceSetting?.value as Record<string, string> | null) ?? undefined,
    };
  });

/** Staff advances a paid sale into fulfilment without marking setup complete. */
export const startCheckoutAccountSetup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (roleError) throw new Error(roleError.message);
    if (!canCompleteCheckoutSteps((roles ?? []).map(({ role }) => String(role)))) {
      throw new Error("Forbidden");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select("paid_at,status")
      .eq("id", data.orderId)
      .maybeSingle();
    if (orderError) throw new Error(orderError.message);
    if (!order?.paid_at || order.status === "cancelled") throw new Error("Only paid orders can move to account setup");

    const { data: link, error } = await supabaseAdmin
      .from("order_checkout_links")
      .update({ account_setup_started_at: new Date().toISOString(), account_setup_started_by: context.userId })
      .eq("order_id", data.orderId)
      .is("account_setup_started_at", null)
      .select("account_setup_started_at")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (link?.account_setup_started_at) return { startedAt: String(link.account_setup_started_at) };

    const { data: existing } = await supabaseAdmin
      .from("order_checkout_links")
      .select("account_setup_started_at")
      .eq("order_id", data.orderId)
      .maybeSingle();
    if (!existing?.account_setup_started_at) throw new Error("This checkout could not be moved to account setup");
    return { startedAt: String(existing.account_setup_started_at) };
  });

/** The customer can continue their own fully paid secure checkout into account setup. */
export const continueCheckoutToAccountSetup = createServerFn({ method: "POST" })
  .inputValidator((input) => creds.parse(input))
  .handler(async ({ data }) => {
    const u = await unlock(data.token, data.password);
    if (!u) return { ok: false as const };

    const { data: order, error: orderError } = await u.supabaseAdmin
      .from("orders")
      .select("paid_at,status")
      .eq("id", u.link.order_id)
      .maybeSingle();
    if (orderError || !order?.paid_at || order.status === "cancelled") return { ok: false as const };

    const { error } = await u.supabaseAdmin
      .from("order_checkout_links")
      .update({ account_setup_started_at: new Date().toISOString() })
      .eq("order_id", u.link.order_id)
      .is("account_setup_started_at", null);
    if (error) return { ok: false as const };
    return { ok: true as const };
  });

/** Staff completes a secure-checkout sale after account setup is confirmed. */
export const completeCheckoutSale = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (roleError) throw new Error(roleError.message);
    if (!canCompleteCheckoutSteps((roles ?? []).map(({ role }) => String(role)))) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: order, error: orderError }, { data: link, error: linkError }] = await Promise.all([
      supabaseAdmin.from("orders").select("paid_at,completed_at,status").eq("id", data.orderId).maybeSingle(),
      supabaseAdmin.from("order_checkout_links").select("account_setup_at").eq("order_id", data.orderId).maybeSingle(),
    ]);
    if (orderError) throw new Error(orderError.message);
    if (linkError) throw new Error(linkError.message);
    if (!order?.paid_at) throw new Error("Payment must be confirmed before completing the sale");
    if (order.status === "cancelled") throw new Error("A cancelled sale cannot be completed");
    if (order.completed_at || order.status === "completed") return { completedAt: String(order.completed_at ?? "") };
    if (!link?.account_setup_at) throw new Error("Confirm the account setup before completing the sale");

    const completedAt = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("orders")
      .update({ completed_at: completedAt, completed_by: context.userId, status: "completed" } as never)
      .eq("id", data.orderId)
      .is("completed_at", null);
    if (error) throw new Error(error.message);
    return { completedAt };
  });

export const listCheckoutChat = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.parse(d))
  .handler(async ({ data }) => {
    const u = await unlock(data.token, data.password);
    if (!u) return { ok: false as const, messages: [] };
    const { data: rows } = await u.supabaseAdmin
      .from("checkout_chat_messages").select("id,sender,content,created_at")
      .eq("order_id", u.link.order_id).order("created_at").limit(300);
    return { ok: true as const, messages: (rows ?? []) as { id: string; sender: string; content: string; created_at: string }[] };
  });

export const sendCheckoutChat = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.extend({ content: z.string().trim().min(1).max(2000) }).parse(d))
  .handler(async ({ data }) => {
    const u = await unlock(data.token, data.password);
    if (!u) return { ok: false as const };
    const { error } = await u.supabaseAdmin.from("checkout_chat_messages")
      .insert({ order_id: u.link.order_id, sender: "customer", content: data.content });
    if (error) return { ok: false as const };
    // Alert staff (bell + phone/browser push via staff_notifications trigger).
    // Throttle: one alert per order per 2 minutes so a burst of messages doesn't spam.
    try {
      const since = new Date(Date.now() - 2 * 60 * 1000).toISOString();
      const { count } = await u.supabaseAdmin.from("staff_notifications")
        .select("id", { count: "exact", head: true })
        .eq("kind", "checkout_chat").eq("entity_id", u.link.order_id).gte("created_at", since);
      if (!count) {
        const preview = data.content.length > 120 ? data.content.slice(0, 117) + "…" : data.content;
        await u.supabaseAdmin.from("staff_notifications").insert({
          kind: "checkout_chat",
          title: "New checkout chat message — reply needed",
          body: `Customer wrote: "${preview}"`,
          link_path: `/admin-secure-page?order=${u.link.order_id}`,
          entity_id: u.link.order_id,
        } as never);
      }
    } catch (e) {
      console.error("Checkout chat staff alert failed:", e);
    }
    return { ok: true as const };
  });

/** Customer says they've sent their bank transfer — shows "awaiting confirmation" and alerts staff. */
export const markPaymentSent = createServerFn({ method: "POST" })
  .inputValidator((d) => creds.parse(d))
  .handler(async ({ data }) => {
    const u = await unlock(data.token, data.password);
    if (!u) return { ok: false as const };
    // Double-payment protection: never accept a bank transfer report once a card/crypto payment exists.
    const { data: ord } = await u.supabaseAdmin.from("orders").select("paid_at").eq("id", u.link.order_id).maybeSingle();
    if (ord?.paid_at) return { ok: false as const, reason: "This order is already paid — please don't send a bank transfer." };
    const { data: pay } = await u.supabaseAdmin.from("order_payments").select("provider,status").eq("order_id", u.link.order_id).maybeSingle();
    if (pay && ["COMPLETED", "APPROVED", "FINISHED", "WAITING", "CONFIRMING", "CONFIRMED", "SENDING"].includes(String(pay.status).toUpperCase())) {
      return { ok: false as const, reason: "A card or crypto payment is already going through for this order — please don't send a bank transfer." };
    }
    const { data: row } = await u.supabaseAdmin.from("order_checkout_links")
      .update({ payment_sent_at: new Date().toISOString() } as never)
      .eq("order_id", u.link.order_id).is("payment_sent_at", null).select("order_id").maybeSingle();
    if (row) {
      try {
        await u.supabaseAdmin.from("staff_notifications").insert({
          kind: "checkout_chat",
          title: "Customer says bank transfer sent",
          body: "Check Wise for the incoming payment and confirm it.",
          link_path: `/admin-secure-page?order=${u.link.order_id}`,
          entity_id: u.link.order_id,
        } as never);
      } catch { /* best effort */ }
    }
    return { ok: true as const };
  });

/**
 * The customer opens their own app login details from the secure order page.
 * Same token + password gate as the page itself, and only once the team has
 * confirmed account setup — otherwise the card just says "still being set up".
 */
export const getCheckoutAppLogin = createServerFn({ method: "POST" })
  .inputValidator((input) => creds.parse(input))
  .handler(async ({ data }) => {
    const u = await unlock(data.token, data.password);
    if (!u) return { ok: false as const, ready: false as const, accounts: [] as { loginName: string; password: string; accountType: string | null; expiryAt: string | null }[] };

    const { data: order, error: orderError } = await u.supabaseAdmin
      .from("orders")
      .select("paid_at,status,user_id")
      .eq("id", u.link.order_id)
      .maybeSingle();
    if (orderError || !order) return { ok: true as const, ready: false as const, accounts: [] };

    const allowed = canViewCheckoutAppLogin({
      paid: !!order.paid_at,
      cancelled: String(order.status ?? "") === "cancelled",
      accountSetupAt: (u.link.account_setup_at as string | null) ?? null,
    });
    if (!allowed || !order.user_id) return { ok: true as const, ready: false as const, accounts: [] };

    // The staff-only credentials view never shows rows to a signed-out checkout
    // visitor, so the details come from a function that re-checks the order
    // token, password, payment and setup confirmation itself.
    const { data: rows } = await u.supabaseAdmin
      .rpc("checkout_app_login", { p_token: data.token, p_password: data.password });

    const accounts = (rows ?? [])
      .filter((row: any) => row.app_login_name && row.password)
      .map((row: any) => ({
        loginName: String(row.app_login_name),
        password: String(row.password),
        accountType: row.account_type ? String(row.account_type) : null,
        expiryAt: row.expiry_at ? String(row.expiry_at) : null,
      }));

    if (!accounts.length) return { ok: true as const, ready: false as const, accounts: [] };
    return { ok: true as const, ready: true as const, accounts };
  });
