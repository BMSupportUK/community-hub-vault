export type OrderStage = "complete" | "setup" | "payment" | "cancelled";
/** Which Orders tab an order belongs in: completed, paid but not set up, or not yet paid. */
export function orderStage(r: { status: string; paid_at: string | null; completed_at: string | null }): OrderStage {
  const st = r.status.toLowerCase();
  if (st === "cancelled") return "cancelled";
  if (r.completed_at || st === "completed") return "complete";
  if (r.paid_at || ["paid", "processing", "shipped"].includes(st)) return "setup";
  return "payment";
}
