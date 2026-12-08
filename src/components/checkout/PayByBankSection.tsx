import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { ExternalLink, Landmark, Loader2, Smartphone } from "lucide-react";
import QRCode from "react-qr-code";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { checkoutStripeSession, checkoutPayByBankProvider, checkoutGoCardlessBank, checkoutWiseBank } from "@/lib/checkout-pay.functions";
import { wisePhoneJourney, wisePhoneQrValue } from "@/lib/wise-pay";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { PAY_BY_BANK_BANKS, PAY_BY_BANK_INTRO, PAY_BY_BANK_NOTE } from "@/lib/pay-by-bank";

/**
 * Pay by Bank (open banking) on the secure checkout card-invoice sidebar.
 * Creates a Stripe Checkout session restricted to pay_by_bank and embeds it
 * inline; the manual bank transfer system is unaffected.
 */
export function PayByBankSection({ token, password, preview = false, hideCardNote = false }: { token: string; password: string; preview?: boolean; hideCardNote?: boolean }) {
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
  const [wiseHandoff, setWiseHandoff] = useState<"phone" | "computer" | null>(null);
  // GoCardless is paused until the account is verified: Stripe unless Wise is switched on.
  const GOCARDLESS_ENABLED = false;
  useEffect(() => {
    if (preview) return;
    getProvider({ data: { token, password } }).then((r) => setProvider(r.provider === "gocardless" && !GOCARDLESS_ENABLED ? "stripe" : r.provider)).catch(() => {});
  }, [token, password, preview, getProvider]);

  const start = async () => {
    setPaying(true); setErr(null);
    const returnUrl = `${window.location.origin}${window.location.pathname}${window.location.search}`;
    try {
      if (provider === "wise") {
        const r = await startWise({ data: { token, password } });
        if ("error" in r) setErr(r.error);
        else {
          const url = wisePhoneQrValue(r.url);
          const handoff = wisePhoneJourney(navigator.userAgent, navigator.maxTouchPoints) ? "phone" : "computer";
          setWiseUrl(url);
          setWiseHandoff(handoff);
          // Wise does not retain a merchant return URL, so keep this checkout
          // tab alive behind Wise and let its existing polling detect payment.
          if (handoff === "phone") window.open(url, "_blank", "noopener,noreferrer");
        }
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
        <p className="text-xs text-muted-foreground">Choose <span className="font-semibold text-foreground">Easy bank transfer</span> on Wise’s secure page, then approve in your banking app. On a computer, we’ll show a QR code for your phone.{hideCardNote ? "" : " If your bank isn't offered there, choose Card (Square) instead."}</p>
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
      <button type="button" onClick={() => (clientSecret ? setOpen(true) : start())} disabled={paying || preview} className="w-full h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
        {paying ? <Loader2 className="size-4 animate-spin" /> : <Landmark className="size-4" />}
        {paying ? "Preparing bank payment…" : wiseUrl && wiseHandoff === "computer" ? "Show phone payment code" : "Pay by bank"}
      </button>
      {wiseUrl && wiseHandoff === "computer" && (
        <div className="rounded-xl border border-border bg-surface-2 p-4 space-y-3 text-sm">
          <div className="flex items-start gap-3">
            <Smartphone className="size-5 shrink-0 text-primary" />
            <div>
              <p className="font-semibold text-foreground">Finish on your phone</p>
              <p className="text-xs text-muted-foreground">Open your phone’s normal camera and point it at this code. Tap the Wise link, choose <strong className="text-foreground">Easy bank transfer</strong>, then approve in your banking app.</p>
            </div>
          </div>
          <div className="mx-auto w-fit rounded-xl bg-primary-foreground p-4" aria-label="Wise phone payment QR code">
            <QRCode value={wiseUrl} size={208} level="M" />
          </div>
          <p className="text-xs text-muted-foreground">Keep this page open — it updates by itself once your payment arrives.</p>
          <a href={wiseUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-xs font-semibold text-primary underline underline-offset-2">
            <ExternalLink className="size-3.5" /> Open Wise on this computer instead
          </a>
        </div>
      )}
      {wiseUrl && wiseHandoff === "phone" && (
        <div className="rounded-xl border border-border bg-surface-2 p-3 space-y-2 text-sm">
          <p className="text-foreground">Wise has opened in a new tab. Approve in your banking app, then come back to this page — it updates by itself once payment arrives.</p>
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
