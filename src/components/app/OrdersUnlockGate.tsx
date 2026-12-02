import { useEffect, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { sensitiveGateStatus } from "@/lib/security-gates.functions";
import { ShopOrdersGate } from "@/components/app/ShopOrdersGate";

/** Other customers' orders are only readable while the Orders unlock (password + PIN) is open.
 *  Without it, lists silently show only the owner's own orders, so ask first. */
export function OrdersUnlockGate({ children, title = "Orders" }: { children: ReactNode; title?: string }) {
  const status = useServerFn(sensitiveGateStatus);
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    const check = () => status({ data: { gate: "shop-orders" } }).then((r) => { if (active) setOpen(r.open); }).catch(() => { if (active) setOpen(false); });
    void check();
    const t = setInterval(check, 30_000);
    return () => { active = false; clearInterval(t); };
  }, [status]);
  if (open === null) return <div className="rounded-2xl border border-border bg-card p-5"><Loader2 className="size-5 animate-spin" /></div>;
  if (!open) return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground">Enter your password and PIN to see every customer's orders.</p>
      <ShopOrdersGate onUnlocked={() => setOpen(true)} />
    </div>
  );
  return <>{children}</>;
}
