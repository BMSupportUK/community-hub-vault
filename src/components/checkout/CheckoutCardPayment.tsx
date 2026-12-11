import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Loader2, Lock } from 'lucide-react';
import { checkoutCryptoInvoice, checkoutStripeSession } from '@/lib/checkout-pay.functions';
import { SquareCardPayment } from '@/components/checkout/SquareCardPayment';
import { StripeCheckoutPage } from '@/components/checkout/StripeCheckoutPage';
import { getStripeEnvironment } from '@/lib/stripe';
import { Button } from '@/components/ui/button';

/** Stripe takes cards everywhere; Square is passed only for manual orders staff set to Square. */
export function CheckoutCardPayment({ token, password, method, amountCents, onPaid, onSubmissionChange, submitted = false }: {
 token: string; password: string; method: 'square' | 'stripe' | 'crypto'; amountCents: number; onPaid: () => void | Promise<void>; onSubmissionChange?: (submitted: boolean) => void; submitted?: boolean;
}) {
 if (method === 'crypto') return <CryptoPay token={token} password={password} amountCents={amountCents}/>;
 if (method === 'stripe') return <StripeCardPay token={token} password={password} amountCents={amountCents} onPaid={onPaid} submitted={submitted}/>;
 return <SquareCardPayment key="square" token={token} password={password} onPaid={onPaid} onSubmissionChange={onSubmissionChange} submitted={submitted}/>;
}

/**
 * Where a payment that leaves the page (a bank approval) comes back to: this
 * same secure page, which asks for the order password again. Never carries a password.
 */
export function checkoutReturnUrl(): string {
  const url = new URL(window.location.href);
  url.hash = '';
  url.searchParams.delete('pw');
  return url.toString();
}

function StripeCardPay({ token, password, amountCents, onPaid, submitted }: { token: string; password: string; amountCents: number; onPaid: () => void | Promise<void>; submitted: boolean }) {
  const createSession = useServerFn(checkoutStripeSession);
  const [busy, setBusy] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const start = async () => {
    setBusy(true); setErr(null);
    try {
      // A fresh session each time: opening another method retires the previous one.
      const r = await createSession({ data: { token, password, environment: getStripeEnvironment(), returnUrl: checkoutReturnUrl(), card: true } });
      if ('error' in r) setErr(r.error); else setSecret(r.clientSecret);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-2">
      <Button type="button" onClick={() => submitted ? void onPaid() : void start()} disabled={busy} className="w-full h-12 rounded-xl font-semibold gap-2">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
        {busy ? 'Opening secure payment…' : submitted ? 'Check payment status' : `Pay £${(amountCents / 100).toFixed(2)} by card`}
      </Button>
      <p className="text-xs text-center text-muted-foreground">A secure payment page opens. When your payment goes through you come straight back to this order.</p>
      {err && <p className="text-sm text-destructive">{err}</p>}
      {secret && <StripeCheckoutPage clientSecret={secret} title="Pay by card" onClose={() => { setSecret(null); void onPaid(); }} onComplete={() => { setSecret(null); void onPaid(); }} />}
    </div>
  );
}

function CryptoPay({ token, password, amountCents }: { token: string; password: string; amountCents: number }) {
  const create = useServerFn(checkoutCryptoInvoice);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const start = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await create({ data: { token, password } });
      if ("error" in r) setErr(r.error); else setUrl(r.invoiceUrl);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  if (url) {
    return (
      <div className="space-y-2">
        <iframe src={url} title="Crypto payment" className="w-full h-[640px] rounded-xl border border-border bg-background" allow="clipboard-write" />
        <a href={url} target="_blank" rel="noreferrer" className="block text-center text-xs text-primary hover:underline">Open the payment in a new tab</a>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <button type="button" onClick={start} disabled={busy} className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">
        {busy ? "Preparing payment…" : `Pay £${(amountCents / 100).toFixed(2)} in USDT`}
      </button>
      {err && <p className="text-sm text-destructive">{err}</p>}
    </div>
  );
}
