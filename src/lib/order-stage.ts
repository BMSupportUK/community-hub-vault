export type OrderStage = "complete" | "setup" | "renewed" | "payment" | "cancelled";
/**
 * Which Orders tab an order belongs in: completed, paid but not set up, renewed but still unpaid,
 * or not yet paid. `renewedAt` is the checkout link's renewal_applied_at.
 */
export function orderStage(r: { status: string; paid_at: string | null; completed_at: string | null }, renewedAt?: string | null): OrderStage {
  const st = r.status.toLowerCase();
  if (st === "cancelled") return "cancelled";
  if (r.completed_at || st === "completed") return "complete";
  if (r.paid_at || ["paid", "processing", "shipped"].includes(st)) return "setup";
  if (renewedAt) return "renewed";
  return "payment";
}
