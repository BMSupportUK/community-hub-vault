import { useEffect, useId, useState, type ReactNode } from "react";
import { Ban, Check, Copy, Download, ExternalLink, Hourglass, KeyRound, Link2, Loader2, Send, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { StaffCheckoutChat, StaffCheckoutChatBubble, secureCheckoutUrl } from "@/components/checkout/CheckoutChat";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { OrderStatusBar } from "@/components/checkout/CheckoutTemplate";
import { createCredentialForOrder, getOrderRenewalAccounts, type ApplyOrderResult, type CredentialCandidate } from "@/lib/order-fulfilment.functions";
import { useAuth } from "@/hooks/use-auth";
import { providerSetupLine } from "@/lib/provider-panel.functions";
import { canCancelSecureOrder, canCompleteCheckoutSteps } from "@/lib/checkout-access";
import { cancelOrderAndSquareInvoice } from "@/lib/square-invoices.functions";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { downloadReceipt } from "@/lib/receipt";
import { CREDENTIAL_TIME_STEP, credentialTimeInput } from "@/lib/credential-time";
import { startSecureOrderProgressSync } from "@/lib/secure-order-progress-sync";
import { Checkbox } from "@/components/ui/checkbox";
import { manualRegistrationSchema } from "@/lib/manual-registration";
import { StaffOrderDetails, type StaffOrderDetailsData } from "@/components/checkout/StaffOrderDetails";



function CopyField({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="space-y-1">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="flex gap-2">
        <input readOnly value={value} className="flex-1 min-w-0 h-9 rounded-lg border border-border bg-background px-2 text-xs font-mono" onFocus={(e) => e.currentTarget.select()} />
        <button type="button" onClick={() => { navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); }} className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-medium">
          {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {done ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

/** Secure link + password panel, reused after saving an order and on the orders list. */
export function SecureLinkPanel({ orderId, withChat = true, loginOnly = false, chatBubble = false, orderRef, onDone, sidebarTop }: { orderId: string; withChat?: boolean; loginOnly?: boolean; chatBubble?: boolean; orderRef?: string | null; onDone?: () => void; sidebarTop?: ReactNode }) {
  const { roles } = useAuth();
  const canComplete = canCompleteCheckoutSteps(roles);
  const progressChannelId = useId();
  const [link, setLink] = useState<{ token: string; password: string; payment_sent_at: string | null; account_setup_at: string | null; customer_kind: string | null; skip_registration: boolean; claimed_by: string | null } | null | undefined>(undefined);
  const [registrationBusy, setRegistrationBusy] = useState(false);
  const [orderPaid, setOrderPaid] = useState(false);
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [orderStatus, setOrderStatus] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const cancelOrder = useServerFn(cancelOrderAndSquareInvoice);
  const canCancel = canCancelSecureOrder(roles, { status: orderStatus, paidAt: orderPaid, completedAt: orderCompleted });
  const [panelSkip, setPanelSkip] = useState(false);
  const [orderDetails, setOrderDetails] = useState<StaffOrderDetailsData | null>(null);
  const [detailsError, setDetailsError] = useState(false);
  const [payMethod, setPayMethod] = useState<string | null>(null);
  const [loginName, setLoginName] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [qdCodes, setQdCodes] = useState<{ id: string; label: string; code: string }[]>([]);
  const [qdCodeId, setQdCodeId] = useState("");
  const [expiryLocal, setExpiryLocal] = useState("");
  const [busy, setBusy] = useState(false);
  const createCredential = useServerFn(createCredentialForOrder);
  const loadRenewalAccounts = useServerFn(getOrderRenewalAccounts);
  const setupOnPanel = useServerFn(providerSetupLine);
  const [panelBusy, setPanelBusy] = useState(false);
  const [renewAccounts, setRenewAccounts] = useState<CredentialCandidate[] | null>(null);
  const [renewAccountId, setRenewAccountId] = useState("");
  const [renewMonths, setRenewMonths] = useState(0);
  // Early renewals stack the new months on top of the time the customer still has left.
  const [stackEarly, setStackEarly] = useState(true);
  const [paidLocal, setPaidLocal] = useState("");
  const [setupOpen, setSetupOpen] = useState(false);
  const toLocal = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  // Add months without overflowing (31 Jan + 1 month = 28/29 Feb, not 3 Mar) — matches the database.
  const addMonths = (d: Date, m: number) => {
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + m);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  };
  useEffect(() => {
    if (link?.customer_kind !== "existing" || !renewAccounts || renewMonths <= 0) return;
    const current = renewAccounts.find((a) => a.id === renewAccountId);
    const remaining = current?.expiry_at ? new Date(current.expiry_at).getTime() : 0;
    const base = new Date(stackEarly ? Math.max(remaining, Date.now()) : Date.now());
    addMonths(base, renewMonths);
    setExpiryLocal(toLocal(base));
  }, [renewAccounts, renewAccountId, renewMonths, stackEarly, link?.customer_kind]);
  // New accounts: expiry = date the payment reached us + months bought.
  useEffect(() => {
    if (!link || link.customer_kind === "existing" || renewMonths <= 0 || !paidLocal) return;
    const base = new Date(paidLocal);
    if (Number.isNaN(base.getTime())) return;
    addMonths(base, renewMonths);
    setExpiryLocal(toLocal(base));
  }, [paidLocal, renewMonths, link?.customer_kind]);
  // Manual-customer renewals have no site account to pick: pull the login
  // details saved on their earlier manual order (as shown in admin Customers).
  const [previousLogin, setPreviousLogin] = useState<{ app_login_name: string; password: string | null; expiry_at: string | null } | null | undefined>(undefined);
  const manualRenewal = link?.customer_kind === "existing" && renewAccounts !== null && renewAccounts.length === 0;
  useEffect(() => {
    if (!manualRenewal || !canComplete) return;
    let active = true;
    supabase.rpc("staff_manual_order_previous_login" as never, { p_order_id: orderId } as never).then(({ data }) => {
      if (!active) return;
      const row = (data as unknown as { app_login_name: string; password: string | null; expiry_at: string | null }[] | null)?.[0] ?? null;
      setPreviousLogin(row);
      if (row) {
        setLoginName((v) => v || row.app_login_name || "");
        setAccountPassword((v) => v || row.password || "");
      }
    });
    return () => { active = false; };
  }, [manualRenewal, orderId, canComplete]);
  useEffect(() => {
    if (!manualRenewal || previousLogin === undefined || renewMonths <= 0) return;
    const remaining = previousLogin?.expiry_at ? new Date(previousLogin.expiry_at).getTime() : 0;
    const base = new Date(stackEarly ? Math.max(remaining, Date.now()) : Date.now());
    addMonths(base, renewMonths);
    setExpiryLocal(toLocal(base));
  }, [manualRenewal, previousLogin, renewMonths, stackEarly]);
  useEffect(() => {
    // Load the months bought in both the checkout-page window and the admin
    // Orders "secure page" panel, so the expiry date fills in everywhere.
    if (!link || !canComplete) return;
    loadRenewalAccounts({ data: { orderId } }).then((r) => {
      setRenewAccounts(r.accounts);
      setRenewAccountId(r.suggestedId ?? "");
      setRenewMonths(r.months);
    }).catch((e) => { setRenewAccounts([]); if (loginOnly) toast.error(e instanceof Error ? e.message : "Couldn't load the customer's accounts"); });
  }, [loginOnly, !!link, orderId, canComplete]);
  useEffect(() => {
    let active = true;
    let lastPaidAt: string | null | undefined;
    setLink(undefined);
    setOrderPaid(false);
    setOrderCompleted(false);
    setOrderStatus(null);
    setCancelOpen(false);
    setOrderDetails(null);
    setDetailsError(false);
    const stop = startSecureOrderProgressSync({
      refresh: async () => {
        const [linkResult, orderResult, detailsResult] = await Promise.all([
          supabase.from("order_checkout_links").select("token,password,payment_sent_at,account_setup_at,customer_kind,skip_registration,claimed_by").eq("order_id", orderId).maybeSingle(),
          supabase.rpc("staff_checkout_order_summary" as never, { p_order_id: orderId } as never),
          supabase.rpc("staff_checkout_order_details", { p_order_id: orderId }),
        ]);
        if (!active || linkResult.error || orderResult.error) return;
        const skipResult = await supabase.from("order_panel_skips").select("order_id").eq("order_id", orderId).maybeSingle();
        if (!active) return;
        setPanelSkip(!!skipResult.data);
        setDetailsError(!!detailsResult.error);
        if (!detailsResult.error) setOrderDetails(detailsResult.data as unknown as StaffOrderDetailsData | null);
        const orderData = (orderResult.data as unknown as { status: string; paid_at: string | null; completed_at: string | null; manual_pay_method: string | null }[] | null)?.[0];
        setLink((linkResult.data as never) ?? null);
        setOrderPaid(!!orderData?.paid_at);
        setOrderCompleted(!!orderData?.completed_at);
        setOrderStatus(orderData?.status ?? null);
        setPayMethod(orderData?.manual_pay_method?.toLowerCase() ?? null);
        // Do not overwrite the date being edited in the account setup form.
        const paidAt = orderData?.paid_at ?? null;
        if (paidAt !== lastPaidAt) {
          lastPaidAt = paidAt;
          if (paidAt) setPaidLocal(toLocal(new Date(paidAt)));
        }
      },
      subscribe: (refresh) => {
        const channel = supabase.channel(`secure-order-progress:${orderId}:${progressChannelId}`)
          .on("postgres_changes", { event: "UPDATE", schema: "private", table: "orders", filter: `id=eq.${orderId}` }, refresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "order_checkout_links", filter: `order_id=eq.${orderId}` }, refresh)
          .subscribe((status) => { if (status === "SUBSCRIBED") refresh(); });
        return () => { void supabase.removeChannel(channel); };
      },
      isVisible: () => document.visibilityState === "visible",
      every: (refresh, milliseconds) => {
        const timer = window.setInterval(refresh, milliseconds);
        return () => window.clearInterval(timer);
      },
      onReturn: (refresh) => {
        window.addEventListener("focus", refresh);
        document.addEventListener("visibilitychange", refresh);
        return () => {
          window.removeEventListener("focus", refresh);
          document.removeEventListener("visibilitychange", refresh);
        };
      },
    });
    if (canComplete) {
      void supabase.from("qd_dns_codes").select("id,label,code").order("label").then(({ data, error }) => {
        if (!active || error) return;
        const codes = data ?? [];
        setQdCodes(codes);
        if (codes.length > 0) setQdCodeId(codes[0].id);
      });
    }
    return () => { active = false; stop(); };
  }, [orderId, canComplete, progressChannelId]);
  const toggleSetup = async (done: boolean) => {
    if (!canComplete) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("admin_set_account_setup" as never, { p_order_id: orderId, p_done: done } as never);
    setBusy(false);
    if (error) return toast.error(error.message);
    setLink((l) => (l ? { ...l, account_setup_at: (data as string | null) ?? null } : l));
    toast.success(done ? (link?.customer_kind === "existing" ? "Extension confirmed — you can now complete the sale" : "Account confirmed as set up — you can now complete the sale") : "Account set-up confirmation removed");
  };
  // Bank transfer / cash (and similar) payments are confirmed by hand here —
  // Stripe and Square orders mark themselves paid via their own webhooks.
  const markPaid = async () => {
    if (!canComplete) return;
    if (!confirm("Confirm you've received this payment? The customer will be told their payment is confirmed.")) return;
    setBusy(true);
    const { error } = await supabase.rpc("admin_mark_manual_order_paid" as never, { p_order_id: orderId } as never);
    setBusy(false);
    if (error) return toast.error(error.message);
    setOrderPaid(true);
    setPaidLocal(toLocal(new Date()));
    toast.success("Payment marked as received");
  };
  const completeSale = async () => {
    if (!canComplete) return;
    if (!confirm(renewal ? "Mark this renewal as complete?" : "Mark this sale as complete?")) return;
    setBusy(true);
    const { error } = await supabase.rpc("admin_complete_paid_order" as never, { _order_id: orderId } as never);
    setBusy(false);
    if (error) return toast.error(error.message);
    setOrderCompleted(true);
    toast.success(renewal ? "Renewal completed" : "Sale completed");
  };
  const downloadInvoice = async () => {
    setBusy(true);
    try {
      const [{ data: orderRow, error: orderError }, { data: itemRows, error: itemsError }] = await Promise.all([
        supabase.from("orders").select("*").eq("id", orderId).maybeSingle(),
        supabase.from("order_items").select("*").eq("order_id", orderId),
      ]);
      if (orderError) throw orderError;
      if (itemsError) throw itemsError;
      if (!orderRow) throw new Error("Order not found");
      await downloadReceipt(orderRow as never, (itemRows ?? []) as never);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not generate the invoice PDF");
    } finally {
      setBusy(false);
    }
  };
  if (link === undefined) return <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading…</div>;
  if (!link) return <p className="text-sm text-muted-foreground">This order has no secure checkout page (it was added before secure pages existed).</p>;
  const url = secureCheckoutUrl(link.token);
  const renewal = link.customer_kind === "existing";
  const runPanel = async () => {
    if (!canComplete) return;
    const username = renewal ? (manualRenewal ? loginName.trim() : (renewAccounts?.find((a) => a.id === renewAccountId)?.app_login_name ?? "")) : undefined;
    if (renewal && !username) return toast.error("Pick the customer's login to renew first");
    if (!confirm(renewal ? `Renew ${username} on the provider panel now? This uses panel credits.` : "Create a new line on the provider panel now? This uses panel credits.")) return;
    setPanelBusy(true);
    try {
      const r = await setupOnPanel({ data: { orderId, kind: renewal ? "renew" : "create", username } });
      if (!r.ok) return void toast.error(r.error);
      if (!renewal) { setLoginName(r.username); setAccountPassword(r.password); }
      if (r.exp) setExpiryLocal(toLocal(new Date(/\d{2}:\d{2}/.test(r.exp) ? r.exp.trim().replace(" ", "T").slice(0, 16) : `${r.exp.slice(0, 10)}T23:59`)));
      window.dispatchEvent(new Event("panel-credits-changed"));
      toast.success(r.again ? "Already done on the panel — details filled in" : renewal ? `Renewed on the panel until ${r.exp}` : "Line created on the panel — check the details, then save and send");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Provider panel error");
    } finally { setPanelBusy(false); }
  };
  const togglePanelSkip = async (next: boolean) => {
    const { error } = next
      ? await supabase.from("order_panel_skips").insert({ order_id: orderId })
      : await supabase.from("order_panel_skips").delete().eq("order_id", orderId);
    if (error) return void toast.error(error.message);
    setPanelSkip(next);
  };
  const panelSkipBox = canComplete && renewal && !link.account_setup_at ? (
    <label className="flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-xs"><input type="checkbox" checked={panelSkip} onChange={(event) => void togglePanelSkip(event.target.checked)} className="mt-0.5" /><span><span className="font-medium">Already renewed on the provider panel</span><span className="block text-muted-foreground">Completing this sale won't extend the line on the panel again.</span></span></label>
  ) : null;
  const panelButton = canComplete && orderPaid && !link.account_setup_at && !(renewal && panelSkip) ? (
    <button type="button" disabled={panelBusy || busy} onClick={runPanel} className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-primary/50 text-primary text-xs font-semibold disabled:opacity-50">
      {panelBusy ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />} {renewal ? "Renew on provider panel" : "Create on provider panel"}
    </button>
  ) : null;
  const sendCredentials = async () => {
    if (!canComplete) return;
    if (!loginName.trim() || !accountPassword.trim()) return toast.error("Username and password are required");
    setBusy(true);
    try {
      const chosen = expiryLocal ? new Date(expiryLocal) : null;
      const result = await createCredential({ data: { orderId, loginName: loginName.trim(), password: accountPassword, expiresAt: chosen && !Number.isNaN(chosen.getTime()) ? chosen.toISOString() : undefined } }) as ApplyOrderResult;
      if (result.status !== "applied") {
        toast.error(result.status === "no_term" ? "The subscription length couldn't be read from the order — pick the expiry date & time below and save again" : "The account details could not be saved");
        return;
      }
      if (chosen && result.months > 0) {
        const { data: newExp, error: expError } = await supabase.rpc("staff_set_order_credential_expiry" as never, { p_order_id: orderId, p_credential_id: result.credentialId || null, p_expiry: chosen.toISOString() } as never);
        if (expError) throw expError;
        result.newExpiry = new Date((newExp as unknown as string) ?? chosen.toISOString()).toISOString();
      }
      const selectedCode = qdCodes.find((code) => code.id === qdCodeId);
      // Remember the chosen QD code on the link so the customer's secure page shows it.
      await supabase.from("order_checkout_links").update({ qd_code_id: selectedCode?.id ?? null } as never).eq("order_id", orderId);
      // The subscription starts when staff save the details, not when the
      // payment arrived — an order paid overnight but processed the next day
      // would otherwise show the customer the wrong start date.
      const starts = new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
      const expires = new Date(result.newExpiry).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
      const message = [
        "Your login details are as follows:",
        `Username: ${loginName.trim()}`,
        `Password: ${accountPassword}`,
        ...(result.months > 0 ? [`Subscription length: ${result.months} month${result.months === 1 ? "" : "s"}`] : []),
        `Starts: ${starts}`,
        `Expires: ${expires}`,
        selectedCode ? `QD app login code (${selectedCode.label}): ${selectedCode.code}` : "If you use the QD app, ask us in this chat for your QD login code.",
      ].join("\n");
      const { error } = await supabase.from("checkout_chat_messages").insert({ order_id: orderId, sender: "staff", staff_id: (await supabase.auth.getUser()).data.user?.id, content: message });
      if (error) throw error;
      const { data, error: setupError } = await supabase.rpc("admin_set_account_setup" as never, { p_order_id: orderId, p_done: true } as never);
      if (setupError) throw setupError;
      setLink((current) => current ? { ...current, account_setup_at: (data as string | null) ?? new Date().toISOString() } : current);
      setAccountPassword("");
      setSetupOpen(false);
      toast.success("Account saved and login details sent in the chat");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : (error as { message?: string })?.message ?? "Account details could not be sent");
    } finally {
      setBusy(false);
    }
  };
  const selectedQd = qdCodes.find((code) => code.id === qdCodeId);
  const extraFields = (
    <>
      <label className="block space-y-1"><span className="text-xs font-medium">Date the payment reached us</span><input type="datetime-local" step={CREDENTIAL_TIME_STEP} value={paidLocal} onChange={(event) => setPaidLocal(credentialTimeInput(event.target.value))} className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm" /><span className="block text-[11px] text-muted-foreground">{renewMonths > 0 ? `The ${renewMonths} month${renewMonths === 1 ? " bought is" : "s bought are"} added from this date.` : "The order's length couldn't be read — set the expiry below."}</span></label>
      <label className="block space-y-1"><span className="text-xs font-medium">Subscription expiry date &amp; time</span><input type="datetime-local" step={CREDENTIAL_TIME_STEP} value={expiryLocal} onChange={(event) => setExpiryLocal(credentialTimeInput(event.target.value))} className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm" /><span className="block text-[11px] text-muted-foreground">Filled in automatically from the payment date — change it if needed.</span></label>
      <label className="block space-y-1"><span className="text-xs font-medium">QD app login code (DNS code from admin dashboard)</span><select value={qdCodeId} onChange={(event) => setQdCodeId(event.target.value)} className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm"><option value="">Customer is not using QD</option>{qdCodes.map((code) => <option key={code.id} value={code.id}>{code.label} — {code.code}</option>)}</select></label>
      {selectedQd ? (
        <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2"><div className="text-[11px] text-muted-foreground">QD login code that will be sent</div><div className="font-mono text-base font-semibold break-all">{selectedQd.code}</div></div>
      ) : qdCodes.length === 0 ? <p className="text-[11px] text-warning">No DNS codes saved in the admin dashboard yet.</p> : null}
    </>
  );
  const renewalExtra = (
    <>
      <p className="text-[11px] text-muted-foreground">{previousLogin === undefined ? "Looking up this customer's earlier order…" : previousLogin ? `Filled in from this customer's earlier order${previousLogin.expiry_at ? ` — it ran out ${new Date(previousLogin.expiry_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}` : ""}. Change anything that's different.` : "No earlier order found for this customer — enter their login details."}</p>
      <label className="flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-xs"><input type="checkbox" checked={stackEarly} onChange={(event) => setStackEarly(event.target.checked)} className="mt-0.5" /><span><span className="font-medium">Add the new {renewMonths > 0 ? `${renewMonths} month${renewMonths === 1 ? "" : "s"}` : "months"} on top of any time left</span><span className="block text-muted-foreground">Untick to start the new length from today instead.</span></span></label>
      <label className="block space-y-1"><span className="text-xs font-medium">New subscription expiry date &amp; time</span><input type="datetime-local" step={CREDENTIAL_TIME_STEP} value={expiryLocal} onChange={(event) => setExpiryLocal(credentialTimeInput(event.target.value))} className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm" /></label>
      <label className="block space-y-1"><span className="text-xs font-medium">QD app login code (DNS code from admin dashboard)</span><select value={qdCodeId} onChange={(event) => setQdCodeId(event.target.value)} className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm"><option value="">Customer is not using QD</option>{qdCodes.map((code) => <option key={code.id} value={code.id}>{code.label} — {code.code}</option>)}</select></label>
    </>
  );
  const loginFields = (
    <>
      <label className="block space-y-1"><span className="text-xs font-medium">Username</span><input value={loginName} onChange={(event) => setLoginName(event.target.value)} autoComplete="off" className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm" /></label>
      <label className="block space-y-1"><span className="text-xs font-medium">Password</span><input value={accountPassword} onChange={(event) => setAccountPassword(event.target.value)} autoComplete="off" className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm" /></label>
      {manualRenewal ? renewalExtra : extraFields}
    </>
  );
  const confirmations = (
    <div className="space-y-3 min-w-0" role="region" aria-label="Payment and subscription confirmations">
      {roles.includes("admin") && !link.claimed_by && <label className="flex items-center gap-3 text-sm"><Checkbox disabled={registrationBusy} checked={link.skip_registration} onCheckedChange={async (value) => {
        const input = manualRegistrationSchema.safeParse({ orderId, skip: value === true });
        if (!input.success) return toast.error("Invalid account creation choice");
        setRegistrationBusy(true);
        try {
          const { data, error } = await supabase.rpc("admin_set_manual_registration", { p_order_id: input.data.orderId, p_skip: input.data.skip });
          if (error) throw error;
          setLink((current) => current ? { ...current, skip_registration: data === true } : current);
          toast.success(data ? "Site account creation is not required" : "Site account creation is required");
        } catch (error) { toast.error((error as { message?: string }).message ?? "Could not save account creation choice"); }
        finally { setRegistrationBusy(false); }
      }} />Don't require a site account</label>}
      <div className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${orderPaid ? "border-success/40 bg-success/10 text-success" : "border-destructive/40 bg-destructive/10 text-destructive"}`}>
        {orderPaid ? <Check className="size-4" /> : <Hourglass className="size-4" />}
        {orderPaid ? "PAID — payment confirmed by staff" : "NOT PAID YET — no payment has been confirmed"}
      </div>
      {canComplete && orderPaid && (
        <button type="button" disabled={busy} onClick={downloadInvoice} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-border bg-surface-2 text-xs font-semibold hover:bg-surface-2/80 disabled:opacity-60">
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />} Download invoice PDF
        </button>
      )}
      {canComplete && !orderPaid && payMethod && !["stripe", "square"].includes(payMethod) && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border px-3 py-2.5">
          <p className="text-xs text-muted-foreground flex-1 min-w-40">Waiting on {payMethod === "bank_transfer" || payMethod === "bank" ? "the bank transfer" : payMethod === "cash" ? "the cash payment" : "payment"}. Tap the button below only once the money has arrived.</p>
          <button type="button" disabled={busy} onClick={markPaid} className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border-2 border-success text-success bg-background text-xs font-semibold disabled:opacity-60">
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : null} Mark as paid
          </button>
        </div>
      )}
      {orderPaid && <div className={`rounded-lg border px-3 py-2.5 space-y-2 ${link.account_setup_at ? "border-success/40 bg-success/10" : "border-border"}`}>
        <div className="flex items-center gap-2 text-sm font-medium"><UserCheck className={`size-4 ${link.account_setup_at ? "text-success" : "text-muted-foreground"}`} /> {renewal ? "Subscription extended (renewal)" : "Account set up"}</div>
        <p className="text-xs text-muted-foreground">{link.account_setup_at ? `Confirmed ${new Date(link.account_setup_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}. The sale can now be completed.` : renewal ? "Confirm the customer's subscription has been extended. The sale can't be completed until you do." : "Confirm the customer's new account is set up. The sale can't be completed until you do."}</p>
        {renewal && !manualRenewal && panelButton}
        {canComplete && <button type="button" disabled={busy || ((!renewal || manualRenewal) && !link.account_setup_at)} onClick={() => toggleSetup(!link.account_setup_at)} className={`inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-medium disabled:opacity-60 ${link.account_setup_at ? "border border-border text-muted-foreground" : "bg-success text-background"}`}>
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} {link.account_setup_at ? "Undo confirmation" : (renewal ? "Confirm extension is done" : "Confirm account is set up")}
        </button>}
        {canComplete && orderPaid && link.account_setup_at && !orderCompleted && (
          <button type="button" disabled={busy} onClick={completeSale} className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-success text-background text-xs font-semibold disabled:opacity-60">
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} {renewal ? "Complete renewal" : "Complete sale"}
          </button>
        )}
        {orderCompleted && <p className="text-xs text-success font-medium">Sale completed.</p>}
      </div>}
    </div>
  );
  const fields = (
    <div className={`space-y-3 min-w-0 ${""}`}>
      {!loginOnly && canCancel && <Button variant="destructive" size="sm" disabled={busy || cancelling || panelBusy} onClick={() => setCancelOpen(true)} className="gap-2"><Ban className="size-4" /> Cancel order</Button>}
      <AlertDialog open={cancelOpen} onOpenChange={(open) => { if (!cancelling) setCancelOpen(open); }}>
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel order {orderRef || orderDetails?.ref || `#${orderId.slice(0, 8)}`}?</AlertDialogTitle>
            <AlertDialogDescription>This will cancel this unpaid order and attempt to cancel any outstanding invoice. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Keep order</AlertDialogCancel>
            <Button variant="destructive" disabled={cancelling || !canCancel} onClick={async () => {
              if (!canCancel || cancelling) return;
              setCancelling(true);
              try {
                const result = await cancelOrder({ data: { orderId } });
                if (!result.orderCancelled) throw new Error("The order could not be cancelled");
                setOrderStatus("cancelled");
                setOrderDetails((current) => current ? { ...current, status: "cancelled" } : current);
                setCancelOpen(false);
                toast.success("Order cancelled");
                if (result.invoiceError && !/No Square invoice/i.test(result.invoiceError)) toast.warning(`Order cancelled, but the invoice needs checking: ${result.invoiceError}`);
                onDone?.();
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "The order could not be cancelled");
              } finally { setCancelling(false); }
            }}>{cancelling ? <Loader2 className="size-4 animate-spin" /> : <Ban className="size-4" />} {cancelling ? "Cancelling…" : "Yes, cancel order"}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {orderStatus === "cancelled" ? <p role="status" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">Order cancelled</p> : <OrderStatusBar
        step={orderCompleted ? 3 : orderPaid ? 2 : 1}
        awaitingConfirmation={!!link.payment_sent_at && !orderPaid}
        accountSetup={!!link.account_setup_at}
        renewal={renewal}
      />}
      {orderStatus !== "cancelled" && link.payment_sent_at && !orderPaid && (
        <div className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs"><Hourglass className="size-3.5 text-warning" /> Customer says payment was sent {new Date(link.payment_sent_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} — awaiting confirmation</div>
      )}
      {orderDetails && <StaffOrderDetails details={orderDetails} />}
      {detailsError && <p className="text-sm text-destructive">Could not load customer order details. Retrying automatically…</p>}
      {!chatBubble && orderStatus !== "cancelled" && confirmations}
      {orderStatus !== "cancelled" && canComplete && (!renewal || manualRenewal) && orderPaid && !link.account_setup_at && (
        <Dialog open={setupOpen} onOpenChange={setSetupOpen}>
          <DialogTrigger asChild>
            <button type="button" className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-semibold"><KeyRound className="size-4" /> {manualRenewal ? "Enter the renewal login details" : "Set up the new account"}</button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><KeyRound className="size-4 text-primary" /> {manualRenewal ? "Confirm the renewal" : "Complete the new account"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">Enter the service login details. Saving them records the customer's login and sends the username, password, subscription length, dates and QD code in the checkout chat.</p>
              {panelSkipBox}{panelButton}
              {loginFields}
              <button type="button" disabled={busy || !loginName.trim() || !accountPassword.trim() || (manualRenewal && !expiryLocal)} onClick={sendCredentials} className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50">{busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Save and send login details</button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
  const linkFields = (
    <div className="space-y-3 min-w-0">
      <div className="text-xs font-medium">Send to the customer</div>
      <CopyField label="Secure page link" value={url} />
      <CopyField label="Password" value={link.password} />
      <CopyField label="Link + password (to send to the customer)" value={`${url}${url.includes("?") ? "&" : "?"}pw=${encodeURIComponent(link.password)}`} />
      {canComplete && <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline"><ExternalLink className="size-3.5" /> Open page</a>}
    </div>
  );
  if (loginOnly && !canComplete) return null;
  if (loginOnly) {
    if (renewal) {
      if (!orderPaid) return <p className="text-sm text-muted-foreground">The renewal expiry can be set once the order is paid.</p>;
      if (link.account_setup_at) return <p className="text-sm text-success">Renewal confirmed on {new Date(link.account_setup_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}.</p>;
      if (renewAccounts === null) return <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Loading accounts…</div>;
      if (renewAccounts.length === 0) return (
        <div className="space-y-3">
          {loginFields}
          <button type="button" disabled={busy || !loginName.trim() || !accountPassword.trim() || !expiryLocal} onClick={async () => { await sendCredentials(); onDone?.(); }} className="inline-flex w-full items-center justify-center gap-2 h-10 px-3 rounded-lg bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50">{busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Save and send renewal details</button>
        </div>
      );
      const saveRenewal = async () => {
        if (!canComplete) return;
        const chosen = new Date(expiryLocal);
        if (!expiryLocal || Number.isNaN(chosen.getTime())) return toast.error("Pick the new expiry date & time");
        if (chosen.getTime() <= Date.now()) return toast.error("The new expiry must be in the future");
        setBusy(true);
        try {
          const { error } = await supabase.rpc("staff_set_order_credential_expiry" as never, { p_order_id: orderId, p_credential_id: renewAccountId, p_expiry: chosen.toISOString() } as never);
          if (error) throw error;
          const account = renewAccounts.find((a) => a.id === renewAccountId);
          const expires = chosen.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
          const { error: chatError } = await supabase.from("checkout_chat_messages").insert({ order_id: orderId, sender: "staff", staff_id: (await supabase.auth.getUser()).data.user?.id, content: `Your subscription has been renewed.\n${account?.app_login_name ? `Account: ${account.app_login_name}\n` : ""}New expiry: ${expires}\nJust restart your app to carry on watching.` });
          if (chatError) throw chatError;
          const { data, error: setupError } = await supabase.rpc("admin_set_account_setup" as never, { p_order_id: orderId, p_done: true } as never);
          if (setupError) throw setupError;
          setLink((current) => current ? { ...current, account_setup_at: (data as string | null) ?? new Date().toISOString() } : current);
          toast.success("Renewal expiry saved and sent in the chat");
          onDone?.();
        } catch (error) {
          toast.error(error instanceof Error ? error.message : (error as { message?: string })?.message ?? "Renewal could not be saved");
        } finally {
          setBusy(false);
        }
      };
      return (
        <div className="space-y-3">
          <label className="block space-y-1"><span className="text-xs font-medium">Account to renew</span><select value={renewAccountId} onChange={(event) => setRenewAccountId(event.target.value)} className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm">{renewAccounts.map((a) => <option key={a.id} value={a.id}>{a.app_login_name?.trim() || `Account ${a.account_number ?? "?"}`}{a.expiry_at ? ` — currently expires ${new Date(a.expiry_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}` : ""}</option>)}</select></label>
          <label className="flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-xs"><input type="checkbox" checked={stackEarly} onChange={(event) => setStackEarly(event.target.checked)} className="mt-0.5" /><span><span className="font-medium">Early renewal — add the new {renewMonths > 0 ? `${renewMonths} month${renewMonths === 1 ? "" : "s"}` : "months"} on top of the time left</span><span className="block text-muted-foreground">Untick to start the new length from today instead.</span></span></label>
          <label className="block space-y-1"><span className="text-xs font-medium">New subscription expiry date &amp; time</span><input type="datetime-local" step={CREDENTIAL_TIME_STEP} value={expiryLocal} onChange={(event) => setExpiryLocal(credentialTimeInput(event.target.value))} className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm" /><span className="block text-[11px] text-muted-foreground">Pre-filled from the months bought where possible — change it if needed.</span></label>
          <button type="button" disabled={busy || !renewAccountId || !expiryLocal} onClick={saveRenewal} className="inline-flex w-full items-center justify-center gap-2 h-10 px-3 rounded-lg bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50">{busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Save renewal expiry</button>
        </div>
      );
    }
    if (!orderPaid) return <p className="text-sm text-muted-foreground">Login details can be added once the order is paid.</p>;
    if (link.account_setup_at) return <p className="text-sm text-success">Login details already sent on {new Date(link.account_setup_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}.</p>;
    return (
      <div className="space-y-3">
        <label className="block space-y-1"><span className="text-xs font-medium">Username</span><input value={loginName} onChange={(event) => setLoginName(event.target.value)} autoComplete="off" className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm" /></label>
        <label className="block space-y-1"><span className="text-xs font-medium">Password</span><input value={accountPassword} onChange={(event) => setAccountPassword(event.target.value)} autoComplete="off" className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm" /></label>
        {extraFields}
        <button type="button" disabled={busy || !loginName.trim() || !accountPassword.trim()} onClick={async () => { await sendCredentials(); onDone?.(); }} className="inline-flex w-full items-center justify-center gap-2 h-10 px-3 rounded-lg bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50">{busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Save and send login details</button>
      </div>
    );
  }
  if (!withChat) return <div className="space-y-4">{fields}{linkFields}</div>;
  // The full-page secure checkout panel keeps the chat as a bottom-corner
  // bubble like the customer's own page; the customer link and password sit
  // in a sidebar on the right so the details get the main width.
  if (chatBubble) return (
    <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        {fields}
        <aside className="min-w-0 space-y-2 lg:border-l lg:border-border lg:pl-6">
          {sidebarTop}
          {orderStatus !== "cancelled" && confirmations}
          {linkFields}
        </aside>
      </div>
      <StaffCheckoutChatBubble orderId={orderId} token={link.token} orderRef={orderRef} />
    </>
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="space-y-4 min-w-0">{fields}{linkFields}</div>
      <aside className="min-w-0 space-y-2 lg:border-l lg:border-border lg:pl-6">
        <div>
          <div className="text-xs font-medium">Chat for this sale only</div>
          <p className="text-[11px] text-muted-foreground">Only messages attached to this order appear here.</p>
        </div>
        <StaffCheckoutChat orderId={orderId} token={link.token} />
      </aside>
    </div>
  );
}

/** Opens the full-page secure checkout panel for this order. */
export function ManualOrderLinkButton({ orderId, orderRef }: { orderId: string; orderRef: string | null }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => navigate({ to: "/admin-secure-page", search: { order: orderId, ref: orderRef ?? undefined } as never })}
      className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-border text-xs font-medium hover:bg-surface-2"
    >
      <Link2 className="size-3.5" /> Secure Order Page
    </button>
  );
}

