import { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'react-qr-code';
import { useServerFn } from '@tanstack/react-start';
import { AlertTriangle, Check, Copy, Loader2, Lock } from 'lucide-react';
import { checkoutCryptoPayment, checkoutCryptoStatus, checkoutStripeSession } from '@/lib/checkout-pay.functions';
import { SquareCardPayment } from '@/components/checkout/SquareCardPayment';
import { StripeCheckoutPage } from '@/components/checkout/StripeCheckoutPage';
import { getStripeEnvironment } from '@/lib/stripe';
import { Button } from '@/components/ui/button';
import { cryptoPaymentOpen, cryptoStatusText, type CryptoCheckout } from '@/lib/crypto-checkout';

/** Stripe takes cards everywhere; Square is passed only for manual orders staff set to Square. */
export function CheckoutCardPayment({ token, password, method, amountCents, onPaid, onSubmissionChange, submitted = false }: {
 token: string; password: string; method: 'square' | 'stripe' | 'crypto'; amountCents: number; onPaid: () => void | Promise<void>; onSubmissionChange?: (submitted: boolean) => void; submitted?: boolean;
}) {
 if (method === 'crypto') return <CryptoPay token={token} password={password} amountCents={amountCents} onPaid={onPaid}/>;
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

/** Built-in USDT payment: the address, exact amount and live status all stay on this page. */
function CryptoPay({ token, password, amountCents, onPaid }: { token: string; password: string; amountCents: number; onPaid: () => void | Promise<void> }) {
  const create = useServerFn(checkoutCryptoPayment);
  const readStatus = useServerFn(checkoutCryptoStatus);
  const [payment, setPayment] = useState<CryptoCheckout | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState<'amount' | 'address' | null>(null);
  const paidRef = useRef(false);

  const refresh = useCallback(async () => {
    try {
      const r = await readStatus({ data: { token, password } });
      setPayment(r.payment && (cryptoPaymentOpen(r.payment.status) || r.payment.status === 'finished') ? r.payment : null);
      if (r.payment?.status === 'finished' && !paidRef.current) { paidRef.current = true; void onPaid(); }
    } catch { /* keep what is shown; the next check retries */ }
  }, [token, password, readStatus, onPaid]);

  // Bring back an address already issued for this order, then keep its status live.
  useEffect(() => { void refresh().finally(() => setChecking(false)); }, [token, password]);
  const open = Boolean(payment && cryptoPaymentOpen(payment.status));
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') void refresh(); }, 15000);
    return () => clearInterval(t);
  }, [open, refresh]);

  const start = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await create({ data: { token, password } });
      if ('error' in r) setErr(r.error); else setPayment(r.payment);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const copy = async (what: 'amount' | 'address', value: string) => {
    try { await navigator.clipboard.writeText(value); setCopied(what); setTimeout(() => setCopied(null), 2000); } catch { setErr('Copying is blocked on this device – please copy it by hand.'); }
  };

  if (checking) return <p className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Checking your payment…</p>;

  if (!payment) {
    return (
      <div className="space-y-2">
        <Button type="button" onClick={() => void start()} disabled={busy} className="w-full h-12 rounded-xl font-semibold gap-2">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
          {busy ? 'Preparing your payment…' : `Pay £${(amountCents / 100).toFixed(2)} in USDT`}
        </Button>
        <p className="text-xs text-center text-muted-foreground">Your payment address and the exact amount appear here. You stay on this page.</p>
        {err && <p className="text-sm text-destructive">{err}</p>}
      </div>
    );
  }

  const seen = payment.status !== 'waiting';
  return (
    <div className="space-y-3" data-testid="crypto-checkout">
      <div className="rounded-xl border border-border bg-surface-2 p-3">
        <div className="text-xs text-muted-foreground">1. Send exactly</div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <div className="text-lg font-bold tabular-nums break-all">{payment.amount} {payment.currency}</div>
          <Button type="button" variant="outline" size="sm" className="shrink-0 gap-1.5" onClick={() => void copy('amount', payment.amount)}>
            {copied === 'amount' ? <Check className="size-4" /> : <Copy className="size-4" />} {copied === 'amount' ? 'Copied' : 'Copy amount'}
          </Button>
        </div>
        <div className="mt-1 text-xs text-muted-foreground">For your £{(amountCents / 100).toFixed(2)} order. Add your wallet's network fee on top so the full amount arrives.</div>
      </div>

      <div className="rounded-xl border border-border bg-surface-2 p-3">
        <div className="text-xs text-muted-foreground">2. To this address</div>
        <div className="mt-2 flex justify-center">
          <div className="rounded-lg bg-white p-3"><QRCode value={payment.address} size={168} level="M" aria-label="Payment address QR code" /></div>
        </div>
        <div className="mt-2 break-all rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs">{payment.address}</div>
        <Button type="button" variant="outline" size="sm" className="mt-2 w-full gap-1.5" onClick={() => void copy('address', payment.address)}>
          {copied === 'address' ? <Check className="size-4" /> : <Copy className="size-4" />} {copied === 'address' ? 'Copied' : 'Copy address'}
        </Button>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
        <p>Send <strong>{payment.currency} on {payment.network} only</strong>. Another coin or network will be lost and cannot be recovered.</p>
      </div>

      <div role="status" className={`flex items-center gap-2 rounded-xl border p-3 text-sm font-medium ${seen ? 'border-primary/50 bg-primary/10' : 'border-border'}`}>
        {payment.status === 'finished' ? <Check className="size-4 text-primary" /> : <Loader2 className="size-4 animate-spin" />}
        <span className="min-w-0">{cryptoStatusText(payment.status)}</span>
      </div>
      {payment.status === 'partially_paid' && (
        <p className="text-xs text-destructive">We have received {payment.actuallyPaid} of {payment.amount} {payment.currency}. Send the rest to the same address, or message us in the chat.</p>
      )}
      <Button type="button" variant="outline" className="w-full" onClick={() => void refresh()}>Check payment status</Button>
      {err && <p className="text-sm text-destructive">{err}</p>}
    </div>
  );
}
