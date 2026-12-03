import { STRIPE_CHECKOUT_ENABLED } from "@/lib/payment-methods";
import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Check, X, Mail } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { sendPaymentOutstandingEmail } from "@/lib/payment-outstanding-email.functions";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fetchInChunks } from "@/lib/chunked-in";
import { fetchOrderUserNames, orderCustomerName } from "@/lib/order-customer-name";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { OrderStatusBar } from "@/components/checkout/CheckoutTemplate";
import { canViewStaffCheckout, canCompleteCheckoutSteps } from "@/lib/checkout-access";
import { canSelectOrderSiteUser } from "@/lib/customer-account-access";
import { ManualOrderLinkButton } from "@/components/checkout/ManualOrderLinkDialog";
import { calculateProfit, type ProfitPayment } from "@/lib/profit-calculation";
import { orderPaymentGroup, orderPaymentLabel } from '@/lib/profit-payment-groups';
import { getProfitOpenBankingOrders } from '@/lib/profit-payment-groups.functions';

import { ShopOrdersGate } from '@/components/app/ShopOrdersGate';
import { sensitiveGateStatus } from '@/lib/security-gates.functions';
import { orderStage, type OrderStage } from '@/lib/order-stage';
import { useProviderFeeRefresh } from '@/hooks/use-provider-fee-refresh';

type Row = {
  id: string;
  status: string;
  total_cents: number;
  created_at: string;
  paid_at: string | null;
  completed_at: string | null;
  shipping_name: string | null;
  existing_username: string | null;
  user_id?: string | null;
  customer_type: string | null;
  order_ref: string | null;
  manual_pay_method: string | null;
};

const STAGE_TABS: [OrderStage, string][] = [["complete", "Complete"], ["setup", "Awaiting account setup"], ["renewed", "Awaiting payment"], ["payment", "Awaiting customer instructions"], ["cancelled", "Cancelled"]];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function money(cents: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(cents / 100);
}

function statusTone(s: string) {
  const v = s.toLowerCase();
  if (["completed", "paid"].includes(v)) return "bg-success/15 text-success border-success/30";
  if (["pending", "processing", "shipped"].includes(v)) return "bg-warning/15 text-warning border-warning/30";
  return "bg-destructive/15 text-destructive border-destructive/30";
}

function paymentLabel(provider: string | null | undefined) {
  return orderPaymentLabel(provider?.toLowerCase());
}

export function OrderStatusAdminCard() {
  const { hasRole, roles } = useAuth();
  const canComplete = canCompleteCheckoutSteps(roles);
  const isAdmin = hasRole("admin");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [methods, setMethods] = useState<Record<string, string>>({});
  const [payments, setPayments] = useState<Record<string, ProfitPayment[]>>({});
  const [renewedAt, setRenewedAt] = useState<Record<string, string>>({});
  const [panelRenewed, setPanelRenewed] = useState<Set<string>>(new Set());
  const [referrers, setReferrers] = useState<Record<string, string>>({});
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [month, setMonth] = useState<number | null>(null);

  const [reload, setReload] = useState(0);
  const [stage, setStage] = useState<OrderStage>("complete");
  useProviderFeeRefresh(canComplete, () => setReload(n => n + 1));
  const [completing, setCompleting] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState("");
  const [payRef, setPayRef] = useState("");
  const needsRef = ["square", "stripe", "wise"].includes(payMethod);
  const completeOrder = async (id: string) => {
    if (needsRef && !payRef.trim()) return toast.error(payMethod === "wise" ? "Enter the Wise transfer number" : `Enter the ${paymentLabel(payMethod)} transaction ID`);
    if (!confirm(payMethod ? `Mark this order as complete, paid by ${paymentLabel(payMethod)}?` : "Mark this order as complete using the payment method saved with it?")) return;
    const { error } = await supabase.rpc("admin_complete_manual_order", { _order_id: id, _method: payMethod || undefined, _reference: payRef.trim() || undefined });
    if (error) return toast.error(error.message);
    toast.success("Order marked complete");
    setCompleting(null); setPayMethod(""); setPayRef("");
    setReload((n) => n + 1);
  };

  const sendOutstanding = useServerFn(sendPaymentOutstandingEmail);
  const [reminding, setReminding] = useState<string | null>(null);
  const sendReminder = async (id: string) => {
    if (!confirm("Email the customer that payment is still outstanding?")) return;
    setReminding(id);
    try {
      const res = await sendOutstanding({ data: { orderId: id } });
      if (res.sent) toast.success("Payment reminder sent");
      else toast.error(res.reason === "no_email" ? "No email address on this order" : "Customer has unsubscribed from emails");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send reminder");
    } finally {
      setReminding(null);
    }
  };

  const fixReference = async (id: string) => {
    const reference = window.prompt("Correct payment reference (e.g. Invoice #39 or the provider payment ID)");
    if (!reference?.trim()) return;
    const { error } = await supabase.rpc("admin_correct_payment_reference", { _order_id: id, _reference: reference.trim() });
    if (error) return setError(error.message);
    setReload((n) => n + 1);
  };

  // Other customers' orders are only returned while the Orders unlock (password + PIN) is open;
  // without it the list silently showed only the owner's own orders.
  const gateStatus = useServerFn(sensitiveGateStatus);
  const [gateOpen, setGateOpen] = useState<boolean | null>(canComplete ? null : true);
  useEffect(() => {
    if (!canComplete) { setGateOpen(true); return; }
    let active = true;
    const check = () => gateStatus({ data: { gate: "shop-orders" } }).then((r) => { if (active) setGateOpen(r.open); }).catch(() => { if (active) setGateOpen(false); });
    void check();
    const t = setInterval(check, 30_000);
    return () => { active = false; clearInterval(t); };
  }, [canComplete, gateStatus]);

  useEffect(() => {
    if (!gateOpen) return;
    let cancelled = false;
    (async () => {
      const { data, error } = !canComplete ? await supabase.rpc("staff_checkout_order_summary" as never) : await supabase
        .from("orders")
        .select("id, user_id, status, total_cents, created_at, paid_at, completed_at, shipping_name, existing_username, customer_type, order_ref, manual_pay_method")
        .order("created_at", { ascending: false })
        .limit(5000);
      if (cancelled) return;
      if (error) return setError(error.message);
      const orders = (data ?? []) as Row[];
      setRows(orders);
      setReferrers({});
      void fetchOrderUserNames(orders.map((o) => o.user_id)).then((n) => { if (!cancelled) setUserNames(n); });
      if (orders.length) {
        let pays: (ProfitPayment & { order_id: string; provider_payment_id: string | null })[];
        try {
          const referrals = await fetchInChunks<{ order_id: string; referrer_name: string }>(orders.map((o) => o.id), (chunk) =>
            supabase.from("order_referrals").select("order_id,referrer_name").in("order_id", chunk),
          );
          if (cancelled) return;
          setReferrers(Object.fromEntries(referrals.map((r) => [r.order_id, r.referrer_name])));
          if (canComplete) {
            const skips = await fetchInChunks<{ order_id: string }>(orders.map((o) => o.id), (chunk) =>
              supabase.from("order_panel_skips").select("order_id").in("order_id", chunk),
            );
            if (cancelled) return;
            setPanelRenewed(new Set(skips.map((s) => s.order_id)));
            const links = await fetchInChunks<{ order_id: string; renewal_applied_at: string | null }>(orders.map((o) => o.id), (chunk) =>
              supabase.from("order_checkout_links").select("order_id,renewal_applied_at").in("order_id", chunk).not("renewal_applied_at", "is", null),
            );
            if (cancelled) return;
            setRenewedAt(Object.fromEntries(links.map((l) => [l.order_id, l.renewal_applied_at as string])));
          }
          pays = await fetchInChunks(orders.map((o) => o.id), (chunk) =>
            supabase.from("order_payments").select("order_id, provider, provider_payment_id, status, currency, provider_fee_cents").in("order_id", chunk),
          );
        } catch (e) {
          if (!cancelled) setError(e instanceof Error ? e.message : "Could not load payment methods");
          return;
        }
        if (cancelled) return;
        const map: Record<string, string> = {};
        const verified = new Map<string, boolean>();
        if (canComplete) {
          const ids = [...new Set(pays.filter(p => p.provider === 'stripe' && p.provider_payment_id?.startsWith('cs_')).map(p => p.order_id))];
          for (let i = 0; i < ids.length; i += 200) {
            try {
              const result = await getProfitOpenBankingOrders({ data: { orderIds: ids.slice(i, i + 200) } });
              for (const entry of result.verified) verified.set(entry.paymentId, entry.openBanking);
            } catch { /* Keep unknown methods explicitly unverified rather than guess. */ }
          }
          if (cancelled) return;
        }
        const paymentMap: Record<string, ProfitPayment[]> = {};
        for (const p of pays) {
          (paymentMap[p.order_id] ??= []).push(p);
        }
        for (const order of orders) {
          const group = orderPaymentGroup(pays.filter(p => p.order_id === order.id), verified, order.manual_pay_method);
          if (group) map[order.id] = group;
        }
        setMethods(map);
        setPayments(paymentMap);
      }
    })();
    return () => { cancelled = true; };
  }, [reload, canComplete, gateOpen]);

  // Live updates: refetch when any order, payment or checkout stage changes.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    const bump = () => { if (t) clearTimeout(t); t = setTimeout(() => setReload((n) => n + 1), 400); };
    const channel = supabase
      .channel(`admin-orders-card-${Math.random().toString(36).slice(2)}`)
      // public.orders is a view, so order/checkout-link writes bump a signal row instead.
      .on("postgres_changes", { event: "*", schema: "public", table: "order_change_signals" }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "order_payments" }, bump)
      .subscribe();
    const interval = setInterval(bump, 60_000);
    return () => { if (t) clearTimeout(t); clearInterval(interval); supabase.removeChannel(channel); };
  }, []);

  const all = rows ?? [];
  const stageCounts = useMemo(() => { const c: Record<OrderStage, number> = { complete: 0, setup: 0, renewed: 0, payment: 0, cancelled: 0 }; for (const r of all) c[orderStage(r, renewedAt[r.id], panelRenewed.has(r.id))]++; return c; }, [all, renewedAt, panelRenewed]);
  const list = all.filter((r) => orderStage(r, renewedAt[r.id], panelRenewed.has(r.id)) === stage);
  const years = useMemo(() => {
    const m = new Map<number, number>();
    for (const r of list) { const y = new Date(r.created_at).getFullYear(); m.set(y, (m.get(y) ?? 0) + 1); }
    return [...m.entries()].sort((a, b) => b[0] - a[0]);
  }, [list]);
  const nowYear = new Date().getFullYear();
  const activeYear = year && years.some(([y]) => y === year) ? year : years.some(([y]) => y === nowYear) ? nowYear : years[0]?.[0] ?? null;
  const months = useMemo(() => {
    const m = new Map<number, number>();
    for (const r of list) { const d = new Date(r.created_at); if (d.getFullYear() === activeYear) m.set(d.getMonth(), (m.get(d.getMonth()) ?? 0) + 1); }
    return [...m.entries()].sort((a, b) => b[0] - a[0]);
  }, [list, activeYear]);
  const nowMonth = new Date().getMonth();
  const activeMonth = month !== null && months.some(([mm]) => mm === month) ? month : activeYear === nowYear && months.some(([mm]) => mm === nowMonth) ? nowMonth : months[0]?.[0] ?? null;
  const shown = list.filter((r) => { const d = new Date(r.created_at); return d.getFullYear() === activeYear && d.getMonth() === activeMonth; });
  const monthTotal = shown.reduce((acc, r) => acc + r.total_cents, 0);

  const pill = (active: boolean) => `px-3 h-8 rounded-lg text-sm font-medium border transition-colors ${active ? "bg-primary text-primary-foreground border-primary" : "bg-surface-2 border-border text-muted-foreground hover:text-foreground"}`;

  if (gateOpen === false) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <h2 className="font-display text-lg font-semibold">Orders</h2>
        <p className="text-sm text-muted-foreground">Enter your password and PIN to see every customer's orders.</p>
        <ShopOrdersGate onUnlocked={() => { setGateOpen(true); setReload((n) => n + 1); }} />
      </div>
    );
  }
  if (gateOpen === null) return <div className="rounded-2xl border border-border bg-card p-5"><Loader2 className="size-5 animate-spin" /></div>;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Orders</h2>
          <p className="text-sm text-muted-foreground">Every order with its current status, by year and month.</p>
        </div>
        {canSelectOrderSiteUser(roles) && (
          <Link to="/admin-add-order" className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-primary text-primary-foreground text-sm font-medium">
            <Plus className="size-4" /> Add manual order
          </Link>
        )}
      </div>

      {error ? <p className="text-sm text-destructive">Could not load orders: {error}</p>
        : rows === null ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading…</div>
        : all.length === 0 ? <p className="text-sm text-muted-foreground">No orders yet.</p>
        : (
          <>
            <div role="tablist" aria-label="Order stage" className="flex flex-wrap gap-2 border-b border-border pb-3">
              {STAGE_TABS.filter(([k]) => k !== "cancelled" || stageCounts.cancelled > 0).map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={stage === k} className={pill(stage === k)} onClick={() => { setStage(k); setYear(null); setMonth(null); }}>{label} ({stageCounts[k]})</button>)}
            </div>
            {list.length === 0 ? <p className="text-sm text-muted-foreground">No orders in this tab.</p> : <>
            <div className="flex flex-wrap gap-2">
              {years.map(([y, n]) => <button key={y} type="button" className={pill(y === activeYear)} onClick={() => { setYear(y); setMonth(null); }}>{y} ({n})</button>)}
            </div>
            <div className="flex flex-wrap gap-2">
              {months.map(([mm, n]) => <button key={mm} type="button" className={pill(mm === activeMonth)} onClick={() => setMonth(mm)}>{MONTHS[mm]} ({n})</button>)}
            </div>
            <p className="text-sm text-muted-foreground">
              {shown.length} order{shown.length === 1 ? "" : "s"} this month · Total {money(monthTotal)}
            </p>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-surface-2 text-muted-foreground text-left">
                  <tr>
                    <th className="px-3 py-2 font-medium">Date</th>
                    <th className="px-3 py-2 font-medium">Customer</th>
                    <th className="px-3 py-2 font-medium">Amount</th>
                    {canComplete && <th className="px-3 py-2 font-medium whitespace-nowrap">Provider fee</th>}
                    {canComplete && <th className="px-3 py-2 font-medium whitespace-nowrap">Net received</th>}
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Paid</th>
                    <th className="px-3 py-2 font-medium">Completed</th>
                    <th className="px-3 py-2 font-medium">Payment method</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => {
                    const fee = calculateProfit({ total_cents: r.total_cents, order_items: [], payments: payments[r.id] ?? [] });
                    const settled = Boolean(r.paid_at || r.completed_at) || ["paid", "completed", "processing", "shipped"].includes(r.status.toLowerCase());
                    return (
                    <tr key={r.id} className="border-t border-border">
                      <td className="px-3 py-2 whitespace-nowrap">{new Date(r.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td>
                      <td className="px-3 py-2">
                        <div>{orderCustomerName(r, userNames)}</div>
                        <div className="text-xs text-muted-foreground">{r.order_ref ?? `#${r.id.slice(0, 8)}`}{r.customer_type ? ` · ${r.customer_type}` : ""}</div>
                        {referrers[r.id] && <div className="text-xs text-muted-foreground">Referred by {referrers[r.id]}</div>}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{money(r.total_cents)}</td>
                      {canComplete && <td className="px-3 py-2 whitespace-nowrap tabular-nums">{!settled ? "—" : fee.feesMissing ? (fee.fees ? `${money(fee.fees)} + unknown` : "Unknown") : money(fee.fees)}</td>}
                      {canComplete && <td className="px-3 py-2 whitespace-nowrap tabular-nums">{!settled ? "—" : fee.feesMissing ? "Unknown" : money(r.total_cents - fee.fees)}</td>}
                      <td className="px-3 py-2 min-w-[150px]">
                        {canViewStaffCheckout(roles) && <div className="mb-1.5"><ManualOrderLinkButton orderId={r.id} orderRef={r.order_ref} /></div>}
                        {r.status.toLowerCase() !== "cancelled" && <div className="mb-1.5 w-32"><OrderStatusBar compact step={r.completed_at ? 3 : r.paid_at ? 2 : 1} /></div>}
                        <span className={`inline-flex px-2 py-0.5 rounded-full border text-xs capitalize ${statusTone(r.status)}`}>{r.status.toLowerCase()}</span>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-xs text-muted-foreground">{r.paid_at ? new Date(r.paid_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : (
                        canComplete && r.customer_type === "manual" && !r.completed_at && r.status.toLowerCase() !== "cancelled" && ["bank_transfer", "bank", "cash"].includes((r.manual_pay_method ?? "").toLowerCase()) ? (
                          <button type="button" disabled={reminding === r.id} onClick={() => sendReminder(r.id)} className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-warning/40 text-warning text-xs font-medium hover:bg-warning/10 disabled:opacity-50">{reminding === r.id ? <Loader2 className="size-3.5 animate-spin" /> : <Mail className="size-3.5" />} Payment reminder</button>
                        ) : "—"
                      )}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-xs text-muted-foreground">{isAdmin && r.customer_type === "manual" && !r.completed_at ? (
                        completing === r.id ? (
                        <div className="flex items-center gap-1.5">
                          <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} aria-label="Payment method" className="h-7 rounded-md border border-border bg-background px-1.5 text-xs text-foreground">
                            <option value="">Use saved method</option>
                            <option value="square">Square card</option>
                            {STRIPE_CHECKOUT_ENABLED && <option value="stripe">Stripe</option>}
                            <option value="wise">Wise (UK only)</option>
                            <option value="cash">Cash</option>
                          </select>
                          {needsRef && <input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder={payMethod === "wise" ? "Wise transfer no." : "Transaction ID"} aria-label="Transaction ID" className="h-7 w-36 rounded-md border border-border bg-background px-1.5 text-xs text-foreground" />}
                          <button type="button" onClick={() => completeOrder(r.id)} aria-label="Confirm complete" className="h-7 px-2 rounded-md bg-success/15 border border-success/40 text-success"><Check className="size-3.5" /></button>
                          <button type="button" onClick={() => { setCompleting(null); setPayMethod(""); }} aria-label="Cancel" className="h-7 px-2 rounded-md border border-border text-muted-foreground"><X className="size-3.5" /></button>
                        </div>
                      ) : <button type="button" onClick={() => { setCompleting(r.id); setPayMethod(r.manual_pay_method ?? ""); setPayRef(""); }} className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-success/40 text-success text-xs font-medium hover:bg-success/10"><Check className="size-3.5" /> Mark complete</button>
                      ) : r.completed_at ? new Date(r.completed_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—"}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-xs">{orderPaymentLabel(methods[r.id] ?? 'pending')}
                        {canComplete && settled && ["square", "stripe", "open_banking"].includes(methods[r.id] ?? "") && (
                          <button type="button" onClick={() => fixReference(r.id)} className="block mt-1 text-xs text-primary underline underline-offset-2">Fix payment reference</button>
                        )}
                      </td>
                    </tr>
                  ); })}
                </tbody>
              </table>
            </div>
            </>}
          </>
        )}
    </div>
  );
}
