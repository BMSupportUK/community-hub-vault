/** Browser-safe rules for Wise Easy bank transfer links (one link per order). */
export const WISE_PAY_PROVIDER = "wise_pay";
/** Easy bank transfer only: never the manual domestic or international transfer options. */
export const WISE_PAY_METHODS = ["PISP"] as const;

export type WisePayRequest = { id?: string; status?: string | null; link?: string | null; reference?: string | null; amount?: { value?: number | string | null; currency?: string | null } | null };

/** The order number the customer and the Wise statement both show (bank references allow 18 characters). */
export function wisePayReference(order: { id: string; order_ref?: string | null }) {
  const raw = String(order.order_ref ?? "").replace(/[^A-Za-z0-9]/g, "") || String(order.id).replace(/-/g, "").slice(0, 8);
  return raw.slice(0, 18).toUpperCase();
}

export function wisePayAmountPence(r: WisePayRequest) {
  return Math.round(Number(r.amount?.value ?? NaN) * 100);
}

/**
 * paid: Wise has completed this order's link for the exact order total in GBP.
 * open: the link can still be paid. stale: wrong amount or currency, so it must be replaced.
 * dead: expired or cancelled.
 */
export function wisePayState(r: WisePayRequest, totalCents: number): "paid" | "open" | "stale" | "dead" {
  const status = String(r.status ?? "").toUpperCase();
  const exact = String(r.amount?.currency ?? "").toUpperCase() === "GBP" && wisePayAmountPence(r) === totalCents;
  if (status === "COMPLETED") return exact ? "paid" : "stale";
  if (status === "PUBLISHED") return exact && !!r.link ? "open" : "stale";
  return "dead";
}
