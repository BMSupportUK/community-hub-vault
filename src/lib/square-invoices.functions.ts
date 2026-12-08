import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isSettledPaymentStatus } from "@/lib/payment-status";
import { voidStripeInvoiceForOrder } from "@/lib/stripe-invoices.functions";

const baseUrl = () =>
  (process.env.SQUARE_ENVIRONMENT ?? "production").toLowerCase() === "sandbox"
    ? "https://connect.squareupsandbox.com"
    : "https://connect.squareup.com";

const SQ_VERSION = "2024-10-17";

async function sqFetch(path: string, init: RequestInit = {}) {
  const token = process.env.SQUARE_ACCESS_TOKEN;
  if (!token) throw new Error("SQUARE_ACCESS_TOKEN not configured");
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "Square-Version": SQ_VERSION,
      ...(init.headers ?? {}),
    },
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : {};
  if (!res.ok) {
    const msg = body?.errors?.[0]?.detail || body?.errors?.[0]?.code || res.statusText;
    throw new Error(`Square API ${res.status}: ${msg}`);
  }
  return body;
}

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .in("role", ["admin", "management"]);
  if (!data || data.length === 0) throw new Error("Not authorized");
}

async function assertAdminOrOrderOwner(supabase: any, userId: string, orderId: string) {
  const { data: roles } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .in("role", ["admin", "management"]);
  if (roles && roles.length > 0) return;
  const { data: order } = await supabase
    .from("orders")
    .select("user_id")
    .eq("id", orderId)
    .maybeSingle();
  if (!order || order.user_id !== userId) throw new Error("Not authorized");
}

export const createSquareInvoiceForOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdminOrOrderOwner(supabase, userId, data.orderId);
    if (data.orderId) throw new Error("Square hosted invoices are no longer used. Send the customer their secure checkout link; BM Support provides the invoice after payment.");

    const locationId = process.env.SQUARE_LOCATION_ID;
    if (!locationId) throw new Error("SQUARE_LOCATION_ID not configured");

    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("id,user_id,total_cents,shipping_name,email,paid_at,status")
      .eq("id", data.orderId)
      .single();
    if (orderErr || !order) throw new Error(orderErr?.message || "Order not found");
    const orderId = order.id;
    if (!orderId) throw new Error("Order id missing");
    if (order.paid_at) throw new Error("Order is already paid");
    if (!order.email) throw new Error("Order has no email address");
    if (!order.total_cents || order.total_cents <= 0) throw new Error("Order total must be greater than zero");

    const currency = "GBP";
    const idemBase = `order-${orderId}-${Date.now()}`;
    const shortRef = orderId.slice(0, 8);

    // Load items so the invoice shows what was purchased, not just an order ref.
    const { data: items } = await supabase
      .from("order_items")
      .select("product_name,quantity,unit_price_cents")
      .eq("order_id", orderId);

    const itemsTotal = (items ?? []).reduce(
      (sum, it) => sum + (it.unit_price_cents ?? 0) * (it.quantity ?? 0),
      0,
    );

    const lineItems =
      items && items.length > 0 && itemsTotal === order.total_cents
        ? items.map((it) => ({
            name: `Order #${shortRef} — ${it.product_name}`,
            quantity: String(it.quantity),
            base_price_money: { amount: it.unit_price_cents, currency },
          }))
        : [
            {
              name:
                items && items.length > 0
                  ? `Order #${shortRef} — ${items.map((i) => i.product_name).join(", ")}`
                  : `Order #${shortRef}`,
              quantity: "1",
              base_price_money: { amount: order.total_cents, currency },
            },
          ];

    // 1. Create or find Square customer
    let customerId: string | undefined;
    try {
      const search = await sqFetch("/v2/customers/search", {
        method: "POST",
        body: JSON.stringify({
          query: { filter: { email_address: { exact: order.email } } },
          limit: 1,
        }),
      });
      customerId = search?.customers?.[0]?.id;
    } catch { /* ignore */ }

    if (!customerId) {
      const [given, ...rest] = (order.shipping_name || "").split(" ");
      const created = await sqFetch("/v2/customers", {
        method: "POST",
        body: JSON.stringify({
          idempotency_key: `${idemBase}-cust`,
          given_name: given || "Customer",
          family_name: rest.join(" ") || undefined,
          email_address: order.email,
        }),
      });
      customerId = created?.customer?.id;
    }
    if (!customerId) throw new Error("Failed to resolve Square customer");

    // 2. Create Square order
    const sqOrder = await sqFetch("/v2/orders", {
      method: "POST",
      body: JSON.stringify({
        idempotency_key: `${idemBase}-ord`,
        order: {
          location_id: locationId,
          customer_id: customerId,
          line_items: lineItems,
        },
      }),
    });
    const squareOrderId = sqOrder?.order?.id;
    if (!squareOrderId) throw new Error("Failed to create Square order");

    // 3. Create draft invoice
    const inv = await sqFetch("/v2/invoices", {
      method: "POST",
      body: JSON.stringify({
        idempotency_key: `${idemBase}-inv`,
        invoice: {
          location_id: locationId,
          order_id: squareOrderId,
          primary_recipient: { customer_id: customerId },
          payment_requests: [{
            request_type: "BALANCE",
            due_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          }],
          delivery_method: "SHARE_MANUALLY",
          accepted_payment_methods: { card: true, square_gift_card: false, bank_account: false, buy_now_pay_later: false },
          title: `Order #${orderId.slice(0, 8)}`,
        },
      }),
    });
    const draftId = inv?.invoice?.id;
    const version = inv?.invoice?.version ?? 0;
    if (!draftId) throw new Error("Failed to create Square invoice");

    // 4. Publish
    const pub = await sqFetch(`/v2/invoices/${draftId}/publish`, {
      method: "POST",
      body: JSON.stringify({ version, idempotency_key: `${idemBase}-pub` }),
    });
    const invoice = pub?.invoice ?? inv?.invoice;

    // 5. Save row
    const row = {
      order_id: orderId,
      square_invoice_id: invoice.id,
      square_order_id: squareOrderId,
      invoice_number: invoice.invoice_number ?? null,
      public_url: invoice.public_url ?? null,
      status: invoice.status ?? "UNPAID",
      amount_cents: order.total_cents,
      currency,
      created_by: userId,
      last_synced_at: new Date().toISOString(),
    };
    const { data: saved, error: upErr } = await supabaseAdmin
      .from("order_invoices")
      .upsert(row, { onConflict: "order_id" })
      .select()
      .single();
    if (upErr) throw new Error(upErr.message);

    return saved;
  });

export const refreshSquareInvoiceStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdminOrOrderOwner(supabase, userId, data.orderId);

    const { data: row } = await supabase
      .from("order_invoices")
      .select("*")
      .eq("order_id", data.orderId)
      .single();
    if (!row) throw new Error("No Square invoice for this order");

    const res = await sqFetch(`/v2/invoices/${encodeURIComponent(String(row.square_invoice_id))}`);
    const invoice = res?.invoice;
    if (!invoice) throw new Error("Square invoice not found");
    // The stored row is server-written, but still confirm the Square invoice belongs to this order.
    if (row.square_order_id && invoice.order_id && String(invoice.order_id) !== String(row.square_order_id)) {
      throw new Error("Square invoice does not match this order");
    }

    const { data: updated, error } = await supabaseAdmin
      .from("order_invoices")
      .update({
        status: invoice.status ?? row.status,
        public_url: invoice.public_url ?? row.public_url,
        invoice_number: invoice.invoice_number ?? row.invoice_number,
        last_synced_at: new Date().toISOString(),
      })
      .eq("order_id", data.orderId)
      .select()
      .single();
    if (error) throw new Error(error.message);

    // If Square reports the invoice as PAID, mark the order paid too and post
    // the automated "payment received" notice to the order + support ticket.
    if (invoice.status === "PAID") {
      const { data: order } = await supabase
        .from("orders")
        .select("id,paid_at")
        .eq("id", data.orderId)
        .maybeSingle();
      if (order && !order.paid_at) {
        await supabaseAdmin
          .from("orders")
          .update({ paid_at: new Date().toISOString() })
          .eq("id", data.orderId);
      }
      const { postOrderPaymentReceivedNotice } = await import("@/lib/order-payment-notice.server");
      const notice = await postOrderPaymentReceivedNotice({
        orderId: data.orderId,
        provider: "Square",
        reference: invoice.invoice_number ?? row.invoice_number ?? row.square_invoice_id,
        receiptUrl: invoice.public_url ?? row.public_url ?? null,
        actorId: userId,
      });
      return { ...(updated as Record<string, unknown>), ticketId: notice.ticketId ?? null };
    }

    return updated;

  });

async function cancelSquareInvoiceForOrder(orderId: string) {
  const { data: row, error: rowError } = await supabaseAdmin
    .from("order_invoices")
    .select("*")
    .eq("order_id", orderId)
    .maybeSingle();
  if (rowError) throw new Error(rowError.message);
  if (!row) throw new Error("No Square invoice for this order");

  const invoiceId = String(row.square_invoice_id);
  const cur = await sqFetch(`/v2/invoices/${encodeURIComponent(invoiceId)}`);
  const currentInvoice = cur?.invoice;
  const currentStatus = String(currentInvoice?.status ?? row.status ?? "").toUpperCase();

  let invoice = currentInvoice;
  if (currentStatus !== "CANCELED" && currentStatus !== "PAID") {
    if (currentInvoice?.version == null) throw new Error("Square invoice version missing");
    const cancelled = await sqFetch(`/v2/invoices/${encodeURIComponent(invoiceId)}/cancel`, {
      method: "POST",
      body: JSON.stringify({ version: currentInvoice.version }),
    });
    invoice = cancelled?.invoice ?? currentInvoice;
  }

  const { data: updated, error } = await supabaseAdmin
    .from("order_invoices")
    .update({
      status: invoice?.status ?? (currentStatus === "PAID" ? "PAID" : "CANCELED"),
      public_url: invoice?.public_url ?? row.public_url,
      invoice_number: invoice?.invoice_number ?? row.invoice_number,
      last_synced_at: new Date().toISOString(),
    })
    .eq("order_id", orderId)
    .select()
    .maybeSingle();
  if (error) throw new Error(error.message);
  return updated ?? row;
}

export const cancelSquareInvoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdminOrOrderOwner(supabase, userId, data.orderId);
    return cancelSquareInvoiceForOrder(data.orderId);
  });

export const cancelOrderAndSquareInvoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdminOrOrderOwner(supabase, userId, data.orderId);

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id,user_id,status,paid_at,completed_at")
      .eq("id", data.orderId)
      .maybeSingle();
    if (orderError || !order) throw new Error(orderError?.message || "Order not found");
    if (order.paid_at || order.completed_at || order.status === "completed") {
      throw new Error("This order can no longer be cancelled.");
    }

    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("order_payments")
      .select("status,provider")
      .eq("order_id", data.orderId)
      .maybeSingle();
    if (paymentError) throw new Error(paymentError.message);
    if (isSettledPaymentStatus(payment?.status)) {
      throw new Error("This paid order cannot be cancelled.");
    }
    if (
      order.user_id === userId &&
      payment?.provider === "bank_transfer" &&
      String(payment?.status ?? "").toLowerCase() === "awaiting_verification"
    ) {
      throw new Error(
        "You've reported a bank transfer for this order — it can't be cancelled while we verify the payment.",
      );
    }

    // A Wise bank link for this order: refuse if it was just paid, otherwise cancel it so it can't be paid later.
    {
      const { supabaseAdmin: wiseAdmin } = await import("@/integrations/supabase/client.server");
      const wisePay = await import("@/lib/wise-pay.server");
      const wise = await wisePay.syncWiseOrder(wiseAdmin, data.orderId).catch(() => ({ paid: false }));
      if (wise.paid) throw new Error("This order has just been paid by bank, so it can't be cancelled.");
      await wisePay.closeWiseLink(wiseAdmin, data.orderId).catch(() => undefined);
    }

    if (order.status !== "cancelled") {
      const { error } = await supabase
        .from("orders")
        .update({ status: "cancelled" } as never)
        .eq("id", data.orderId);
      if (error) throw new Error(error.message);
    }

    let stripeInvoiceStatus: string | null = null;
    try {
      const stripeInv = await voidStripeInvoiceForOrder(data.orderId);
      stripeInvoiceStatus = String((stripeInv as any)?.status ?? null);
    } catch {
      stripeInvoiceStatus = null;
    }

    try {
      const invoice = await cancelSquareInvoiceForOrder(data.orderId);
      return {
        orderCancelled: true,
        invoiceCancelled: String(invoice?.status ?? "").toUpperCase() === "CANCELED",
        invoiceStatus: invoice?.status ?? null,
        invoiceError: null,
        stripeInvoiceStatus,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/No Square invoice|PAID/i.test(message)) {
        return { orderCancelled: true, invoiceCancelled: false, invoiceStatus: null, invoiceError: message, stripeInvoiceStatus };
      }
      console.error("[square-invoices] failed to cancel invoice", { orderId: data.orderId, message });
      return { orderCancelled: true, invoiceCancelled: false, invoiceStatus: null, invoiceError: message, stripeInvoiceStatus };
    }
  });