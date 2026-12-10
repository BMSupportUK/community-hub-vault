import { WISE_PAY_METHODS, WISE_PAY_PROVIDER, wisePayReference, wisePayState, type WisePayRequest } from "@/lib/wise-pay";

/** Wise Easy bank transfer payment links, one per order. Server only. */
const base = () => ((process.env["WISE_ENVIRONMENT"] ?? "live").toLowerCase() === "sandbox" ? "https://api.sandbox.transferwise.tech" : "https://api.wise.com");

export function wisePayReady() {
  return !!(process.env["WISE_API_TOKEN"] ?? "").trim();
}

async function wise(path: string, init: RequestInit = {}) {
  const token = (process.env["WISE_API_TOKEN"] ?? "").trim();
  if (!token) throw new Error("Wise is not set up yet");
  const res = await fetch(`${base()}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "Content-Type": "application/json" } });
  const body: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("[wise-pay]", init.method ?? "GET", path.replace(/\/[0-9a-f-]{36}/i, "/…"), res.status, body?.errors?.[0]?.message ?? body?.message ?? "");
    throw new Error("Wise request failed");
  }
  return body;
}

/** The active business profile and its GBP balance, where every link pays in. */
async function wiseAccount() {
  const profiles: any[] = await wise("/v2/profiles");
  const profile = profiles.find((p) => String(p?.type).toUpperCase() === "BUSINESS" && String(p?.currentState ?? "VISIBLE").toUpperCase() === "VISIBLE");
  if (!profile?.id) throw new Error("No active Wise business profile");
  const balances: any[] = await wise(`/v4/profiles/${profile.id}/balances?types=STANDARD`);
  const gbp = balances.find((b) => String(b?.currency).toUpperCase() === "GBP");
  if (!gbp?.id) throw new Error("No Wise GBP balance");
  return { profileId: Number(profile.id), balanceId: Number(gbp.id) };
}

const reqPath = (profileId: number, id?: string) => `/v2/profiles/${profileId}/acquiring/payment-requests${id ? `/${encodeURIComponent(id)}` : ""}`;

export async function wiseCheckoutApproved(reference: string): Promise<boolean> {
  const { profileId } = await wiseAccount();
  const request = await wise(reqPath(profileId, reference));
  if (!request?.status) throw new Error('Could not check bank approval');
  return !['DRAFT', 'PUBLISHED', 'INVALIDATED', 'EXPIRED'].includes(String(request.status).toUpperCase());
}

async function cancelRequest(profileId: number, id: string) {
  try { await wise(`${reqPath(profileId, id)}/status`, { method: "PUT", body: JSON.stringify({ status: "INVALIDATED" }) }); } catch { /* already closed */ }
}

async function markOrderPaid(supabaseAdmin: any, orderId: string, requestId: string) {
  const { data: order } = await supabaseAdmin.from("orders").select("id,paid_at,status").eq("id", orderId).maybeSingle();
  if (!order || order.paid_at) return false;
  await supabaseAdmin.from("order_payments").update({ status: "COMPLETED" }).eq("order_id", orderId).eq("provider", WISE_PAY_PROVIDER).eq("provider_payment_id", requestId);
  const patch: Record<string, string> = { paid_at: new Date().toISOString() };
  if (order.status !== "completed" && order.status !== "cancelled") patch["status"] = "paid";
  await supabaseAdmin.from("orders").update(patch).eq("id", orderId).is("paid_at", null);
  try {
    const { postOrderPaymentReceivedNotice } = await import("@/lib/order-payment-notice.server");
    await postOrderPaymentReceivedNotice({ orderId, provider: "Open Banking", reference: requestId } as any);
  } catch { /* best effort */ }
  return true;
}

/**
 * Re-reads this order's own Wise link and marks the order paid when Wise has
 * completed it for the exact total. The link id is stored on the order, so a
 * payment can only ever settle the order it was created for.
 */
export async function syncWiseOrder(supabaseAdmin: any, orderId: string): Promise<{ paid: boolean }> {
  if (!wisePayReady()) return { paid: false };
  const { data: row } = await supabaseAdmin.from("order_payments").select("provider,provider_payment_id,status").eq("order_id", orderId).maybeSingle();
  if (row?.provider !== WISE_PAY_PROVIDER || !row.provider_payment_id) return { paid: false };
  const { data: order } = await supabaseAdmin.from("orders").select("id,order_ref,total_cents,paid_at").eq("id", orderId).maybeSingle();
  if (!order) return { paid: false };
  const { profileId } = await wiseAccount();
  const r: WisePayRequest = await wise(reqPath(profileId, String(row.provider_payment_id)));
  if (String(r.reference ?? "") !== wisePayReference(order)) { console.error(`[wise-pay] reference mismatch on order ${orderId}`); return { paid: false }; }
  const state = wisePayState(r, Number(order.total_cents));
  if (state === "paid") { await markOrderPaid(supabaseAdmin, orderId, String(row.provider_payment_id)); return { paid: true }; }
  if (String(r.status ?? "").toUpperCase() === "COMPLETED") console.error(`[wise-pay] amount mismatch on order ${orderId}`);
  return { paid: false };
}

/** Cancels an unpaid Wise link so the order cannot be paid twice by another method. */
export async function closeWiseLink(supabaseAdmin: any, orderId: string) {
  const { data: row, error: readError } = await supabaseAdmin.from("order_payments").select("provider,provider_payment_id,status").eq("order_id", orderId).maybeSingle();
  if (readError) throw new Error(readError.message);
  if (row?.provider !== WISE_PAY_PROVIDER || !row.provider_payment_id || String(row.status).toUpperCase() === "COMPLETED") return;
  const { profileId } = await wiseAccount();
  const path = reqPath(profileId, String(row.provider_payment_id));
  const request = await wise(path);
  if (!['DRAFT', 'PUBLISHED', 'INVALIDATED', 'EXPIRED'].includes(String(request.status).toUpperCase())) throw new Error('A bank payment is awaiting confirmation. Do not pay another way.');
  if (['DRAFT', 'PUBLISHED'].includes(String(request.status).toUpperCase())) await wise(`${path}/status`, { method: 'PUT', body: JSON.stringify({ status: 'INVALIDATED' }) });
  const cancelled = await wise(path);
  if (!['INVALIDATED', 'EXPIRED'].includes(String(cancelled.status).toUpperCase())) throw new Error('Could not cancel the previous bank payment. Do not pay another way.');
}

/** Returns this order's payable Wise link, reusing the open one or creating a fresh one. */
export async function getOrCreateWiseLink(supabaseAdmin: any, order: { id: string; order_ref: string | null; total_cents: number; user_id?: string | null }) {
  const { profileId, balanceId } = await wiseAccount();
  const { data: row } = await supabaseAdmin.from("order_payments").select("provider,provider_payment_id").eq("order_id", order.id).maybeSingle();
  const reference = wisePayReference(order);
  if (row?.provider === WISE_PAY_PROVIDER && row.provider_payment_id) {
    const old: WisePayRequest | null = await wise(reqPath(profileId, String(row.provider_payment_id))).catch(() => null);
    if (old) {
      const state = wisePayState(old, order.total_cents);
      if (state === "open" && old.reference === reference) return { url: String(old.link) };
      if (state === "paid") throw new Error("A payment has already been taken for this order.");
      if (String(old.status ?? "").toUpperCase() === "COMPLETED") throw new Error("A payment has already been taken for this order.");
      if (String(old.status ?? "").toUpperCase() === "PUBLISHED") await cancelRequest(profileId, String(row.provider_payment_id));
    }
  }
  const draft: WisePayRequest = await wise(reqPath(profileId), {
    method: "POST",
    body: JSON.stringify({ balanceId, selectedPaymentMethods: [...WISE_PAY_METHODS], amountValue: order.total_cents / 100, reference, description: `BM Support order ${reference}`, requestType: "SINGLE_USE" }),
  });
  if (!draft.id) throw new Error("Wise did not return a link");
  const live: WisePayRequest = await wise(`${reqPath(profileId, draft.id)}/status`, { method: "PUT", body: JSON.stringify({ status: "PUBLISHED" }) });
  if (wisePayState(live, order.total_cents) !== "open") { await cancelRequest(profileId, draft.id); throw new Error("Wise did not return a link"); }
  const { error } = await supabaseAdmin.from("order_payments").upsert({
    order_id: order.id, provider: WISE_PAY_PROVIDER, provider_payment_id: draft.id, square_payment_id: draft.id,
    status: "PENDING", amount_cents: order.total_cents, currency: "GBP", receipt_url: String(live.link), created_by: order.user_id ?? null,
  }, { onConflict: "order_id" });
  if (error) { await cancelRequest(profileId, draft.id); throw new Error(error.message); }
  return { url: String(live.link) };
}
