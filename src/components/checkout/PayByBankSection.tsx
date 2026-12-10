import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { Landmark, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { checkoutStripeSession, checkoutPayByBankProvider, checkoutGoCardlessBank, checkoutWiseBank } from "@/lib/checkout-pay.functions";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { PAY_BY_BANK_BANKS, PAY_BY_BANK_INTRO, PAY_BY_BANK_NOTE } from "@/lib/pay-by-bank";
import { Button } from '@/components/ui/button';

/**
 * Pay by Bank (open banking) on the secure checkout card-invoice sidebar.
 * Creates a Stripe Checkout session restricted to pay_by_bank and embeds it
 * inline; the manual bank transfer system is unaffected.
 */
export function PayByBankSection({ token, password, preview = false, hideCardNote = false, paymentLocked = false, onCheckStatus }: { token: string; password: string; preview?: boolean; hideCardNote?: boolean; paymentLocked?: boolean; onCheckStatus?: () => void | Promise<void> }) {
  const createSession = useServerFn(checkoutStripeSession);
  const [paying, setPaying] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [banks, setBanks] = useState<string[]>([...PAY_BY_BANK_BANKS]);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data } = await supabase.from("pay_by_bank_banks").select("name").order("name");
      if (alive && data && data.length) setBanks(data.map((r) => r.name));
    };
    void load();
    const ch = supabase.channel(`pay-by-bank-banks-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "pay_by_bank_banks" }, () => { void load(); })
      .subscribe();
    return () => { alive = false; void supabase.removeChannel(ch); };
  }, []);

  const stripeReady = useMemo(() => {
    try { getStripeEnvironment(); return true; } catch { return false; }
  }, []);
  const getProvider = useServerFn(checkoutPayByBankProvider);
  const startGoCardless = useServerFn(checkoutGoCardlessBank);
  const startWise = useServerFn(checkoutWiseBank);
  const [provider, setProvider] = useState<"stripe" | "gocardless" | "wise">("stripe");
  const [wiseUrl, setWiseUrl] = useState<string | null>(null);
  useEffect(() => {
    if (preview) return;
    getProvider({ data: { token, password } }).then((r) => setProvider(r.provider)).catch(() => {});
  }, [token, password, preview, getProvider]);

  const start = async () => {
    setPaying(true); setErr(null);
    const returnUrl = `${window.location.origin}${window.location.pathname}${window.location.search}`;
    try {
      if (provider === "wise") {
        const r = await startWise({ data: { token, password } });
        if ("error" in r) setErr(r.error);
        else { setWiseUrl(r.url); window.open(r.url, "_blank", "noopener,noreferrer"); }
        return;
      }
      if (provider === "gocardless") {
        const r = await startGoCardless({ data: { token, password, returnUrl } });
        if ("error" in r) setErr(r.error);
        else { window.location.href = r.url; return; }
        return;
      }
      const r = await createSession({
        data: {
          token,
          password,
          environment: getStripeEnvironment(),
          returnUrl,
          bank: true,
        },
      });
      if ("error" in r) setErr(r.error);
      else { setClientSecret(r.clientSecret); setOpen(true); }
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setPaying(false);
    }
  };

  if (!stripeReady && provider === "stripe") return null;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
      <div className="flex items-center gap-3">
        <Landmark className="size-5 text-primary shrink-0" />
        <div className="min-w-0">
          <h2 className="font-semibold">Pay by bank</h2>
          <p className="text-xs text-muted-foreground">{PAY_BY_BANK_INTRO}</p>
        </div>
      </div>
      {provider === "wise" ? (
        <p className="text-xs text-muted-foreground">A secure Wise page opens in a new tab. Choose <span className="font-semibold text-foreground">Easy bank transfer</span>, pick your bank there and approve the payment in your banking app.{hideCardNote ? "" : " If your bank isn't offered there, choose Card (Square) instead."}</p>
      ) : (
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-1.5">Supported banks:</p>
        <ul className="flex flex-wrap gap-1.5" aria-label="Banks supported by Pay by Bank">
          {banks.map((b) => (
            <li key={b} className="rounded-full border border-border bg-surface-2 px-2.5 py-0.5 text-xs text-foreground">{b}</li>
          ))}
        </ul>
        {hideCardNote ? null : <p className="mt-2 text-xs text-muted-foreground">{PAY_BY_BANK_NOTE}</p>}
      </div>
      )}
      <Button type="button" onClick={() => paymentLocked ? void onCheckStatus?.() : (clientSecret ? setOpen(true) : start())} disabled={paying || preview || paymentLocked && !onCheckStatus} className="w-full h-11 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2">
        {paying ? <Loader2 className="size-4 animate-spin" /> : <Landmark className="size-4" />}
        {paying ? "Opening your bank…" : paymentLocked ? "Check payment status" : "Pay by bank"}
      </Button>
      {wiseUrl && (
        <div className="rounded-xl border border-border bg-surface-2 p-3 space-y-2 text-sm">
          <p className="text-foreground">Your secure bank payment has opened in a new tab. Keep this page open — it updates by itself once the payment arrives.</p>
          <a href={wiseUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-primary underline underline-offset-2">Open the bank payment again</a>
        </div>
      )}
      <Dialog open={open && !!clientSecret} onOpenChange={setOpen}>
        <DialogContent className="max-w-md w-[calc(100vw-1.5rem)] max-h-[90dvh] overflow-y-auto p-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Landmark className="size-5 text-primary" />Pay by bank</DialogTitle>
          </DialogHeader>
          {clientSecret && (
            <div id="pay-by-bank-checkout" className="rounded-xl overflow-hidden">
              <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret: () => Promise.resolve(clientSecret) }}>
                <EmbeddedCheckout />
              </EmbeddedCheckoutProvider>
            </div>
          )}
        </DialogContent>
      </Dialog>
      {err && <p className="text-sm text-destructive">{err}</p>}
    </section>
  );
}
