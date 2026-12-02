import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type OrderRow = { status: string; paid_at: string | null; manual_pay_method: string | null };

/**
 * Header badge for the "Admin | Shop Orders" button.
 * Red circle = New order count, yellow circle = every other outstanding
 * status (awaiting payment, account setup) — mirrors the workflow tabs on
 * the shop orders screen.
 */
export function PendingOrdersBadge({ rail = false }: { rail?: boolean } = {}) {
  const [newCount, setNewCount] = useState(0);
  const [awaitingCount, setAwaitingCount] = useState(0);
  const [setupCount, setSetupCount] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      // Counts every customer's orders, even before the Orders password/PIN unlock.
      const { data } = await supabase.rpc("admin_order_stage_counts");
      if (!active) return;
      const c = (data ?? {}) as { fresh?: number; awaiting?: number; setup?: number };
      const n = Number(c.fresh ?? 0), a = Number(c.awaiting ?? 0), s = Number(c.setup ?? 0);
      setNewCount(n);
      setAwaitingCount(a);
      setSetupCount(s);
    };
    load();
    const channel = supabase
      // Desktop rail stays mounted when the mobile drawer opens. Each mount
      // needs its own channel, including a remount before cleanup completes.
      .channel(`pending-orders-badge-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_change_signals" },
        () => load(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_invoices" },
        () => load(),
      )
      .subscribe();
    // Realtime postgres_changes above handles fresh updates;
    // this interval is only a reconciliation safety net.
    const interval = setInterval(load, 30_000);
    return () => {
      active = false;
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, []);

  const yellowCount = awaitingCount + setupCount;
  if (newCount <= 0 && yellowCount <= 0) return null;

  const yellowTitle = `Awaiting payment: ${awaitingCount} · Account setup: ${setupCount}`;
  return (
    // On the narrow side rail two circles side by side spill past the rail
    // edge and get clipped, so stack them on the icon's right-hand corners.
    <span className={rail ? "flex flex-col items-end gap-0.5" : "ml-1 inline-flex items-center gap-1 align-middle"}>
      {newCount > 0 && (
        <span
          aria-label={`${newCount} new orders`}
          title={`${newCount} new order${newCount === 1 ? "" : "s"}`}
          className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold leading-none animate-pulse shadow-[0_0_10px_rgba(220,38,38,0.7)]"
        >
          {newCount > 99 ? "99+" : newCount}
        </span>
      )}
      {yellowCount > 0 && (
        <span
          aria-label={yellowTitle}
          title={yellowTitle}
          className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-warning text-warning-foreground text-[10px] font-bold leading-none shadow-[0_0_10px_rgba(202,138,4,0.6)]"
        >
          {yellowCount > 99 ? "99+" : yellowCount}
        </span>
      )}
    </span>
  );
}
