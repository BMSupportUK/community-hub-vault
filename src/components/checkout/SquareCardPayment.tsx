import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { CreditCard, Loader2, LockKeyhole, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { billingCountries } from '@/lib/billing-countries';
import { knownSquareSettings, showSquareCard, warmSquareCardEntry, type SquareCard } from '@/lib/square-card-sdk';
import { checkoutSquareCharge, checkoutSquareConfig, checkoutSquareStatus } from '@/lib/checkout-pay.functions';
import { cardSubmissionStillPending } from '@/lib/pay-choice-lock';

export function SquareCardPayment({ token, password, onPaid, onSubmissionChange, submitted = false }: { token: string; password: string; onPaid: () => void | Promise<void>; onSubmissionChange?: (submitted: boolean) => void; submitted?: boolean }) {
  const config = useServerFn(checkoutSquareConfig);
  const charge = useServerFn(checkoutSquareCharge);
  const checkStatus = useServerFn(checkoutSquareStatus);
  const id = `square-card-${useId().replace(/:/g, '')}`;
  const card = useRef<SquareCard | null>(null);
  const source = useRef<string | null>(null);
  const inFlight = useRef(false);
  const settled = useRef(false);
  const release = useRef<((keep: boolean) => void) | null>(null);
  const putAway = () => { const done = release.current; release.current = null; done?.(!settled.current); };
  const callback = useRef(onPaid); callback.current = onPaid;
  const submissionCallback = useRef(onSubmissionChange); submissionCallback.current = onSubmissionChange;
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const [amount, setAmount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(submitted);
  useEffect(() => { if (submitted) setPending(true); }, [submitted]);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [givenName, setGivenName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [country, setCountry] = useState('GB');
  useEffect(() => {
    let active = true;
    setReady(false); setShown(false); setError(null);
    warmSquareCardEntry();
    void (async () => {
      try {
        // The order check and the card entry run side by side; the fields were usually drawn while the password was typed.
        const checked = config({ data: { token, password } });
        checked.catch(() => {});
        const settings = knownSquareSettings() ?? await checked;
        const slot = document.getElementById(id);
        if (!active || !slot) return;
        const entry = await showSquareCard(settings, slot);
        if (!active) { entry.release(!settled.current); return; }
        release.current = entry.release; setShown(true);
        const order = await checked;
        if (active) { card.current = entry.card; setAmount(order.amountCents); setReady(true); }
      } catch (e) { if (active) setError(e instanceof Error ? e.message : 'Card entry could not load'); }
    })();
    return () => { active = false; card.current = null; putAway(); };
  }, [token, password, retry, id]);
  // Runs while the fields are still on the page, the only moment they can be moved out of sight
  // and kept for the next open (switching payment option and back). Destroyed once the order is paid.
  useLayoutEffect(() => putAway, [token, password, retry, id]);

  async function check() {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError(null);
    try {
      const result = await checkStatus({ data: { token, password } });
      if (result.paid) { settled.current = true; await callback.current(); }
      else {
        const unresolved = ['APPROVED', 'PENDING', 'CONFIRMATION_PENDING'].includes(result.status);
        setPending(unresolved); submissionCallback.current?.(unresolved);
        setError(unresolved ? 'Payment is not confirmed yet. Do not pay again.' : 'No card payment is awaiting confirmation. You can choose how to pay.');
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not check payment'); }
    finally { inFlight.current = false; setBusy(false); }
  }
  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(() => { void check(); }, 15000);
    return () => window.clearInterval(timer);
  }, [pending, token, password]);

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!card.current || inFlight.current || pending) return;
    inFlight.current = true; setBusy(true); setError(null);
    let chargeStarted = false;
    try {
      if (!source.current) {
        const result = await card.current.tokenize({
          amount: (amount / 100).toFixed(2), currencyCode: 'GBP', intent: 'CHARGE',
          customerInitiated: true, sellerKeyedIn: false,
          billingContact: { givenName: givenName.trim(), familyName: familyName.trim(), countryCode: country.trim().toUpperCase() },
        });
        if (result.status !== 'OK' || !result.token) throw new Error(result.errors?.map(e => e.message).filter(Boolean).join(' ') || 'Check your card details and try again.');
        source.current = result.token;
      }
      chargeStarted = true;
      submissionCallback.current?.(true);
      const result = await charge({ data: { token, password, sourceId: source.current } });
      if ('error' in result) {
        if (!result.submitted) source.current = null;
        setPending(result.submitted); submissionCallback.current?.(result.submitted);
        setError(result.error); return;
      }
      if (result.paid) { settled.current = true; await callback.current(); }
      else { setPending(true); setError('We are confirming your payment. Do not pay again.'); }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not confirm the payment. Do not pay again.';
      const unresolved = cardSubmissionStillPending(chargeStarted, message);
      if (chargeStarted && !unresolved) source.current = null;
      setPending(unresolved); submissionCallback.current?.(unresolved);
      setError(message);
    } finally { inFlight.current = false; setBusy(false); }
  }
  return <form onSubmit={pay} className="space-y-4" aria-label="Card payment">
    <h3 className="flex items-center gap-2 font-semibold"><CreditCard className="size-5 text-primary" />Card payment</h3>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="space-y-1"><Label htmlFor={`${id}-first`}>First name on card</Label><Input id={`${id}-first`} value={givenName} onChange={e => setGivenName(e.target.value)} autoComplete="cc-given-name" maxLength={100} required disabled={busy || pending} /></div>
      <div className="space-y-1"><Label htmlFor={`${id}-last`}>Last name on card</Label><Input id={`${id}-last`} value={familyName} onChange={e => setFamilyName(e.target.value)} autoComplete="cc-family-name" maxLength={100} required disabled={busy || pending} /></div>
    </div>
    <div className="space-y-1"><Label htmlFor={`${id}-country`}>Billing country</Label><Select value={country} onValueChange={setCountry} name="billing-country" required disabled={busy || pending}><SelectTrigger id={`${id}-country`} className="w-full"><SelectValue /></SelectTrigger><SelectContent>{billingCountries.map(c => <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>)}</SelectContent></Select></div>
    <div id={id} className="min-h-32 w-full rounded-md bg-card" />
    {!shown && !error && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Loading secure card entry…</p>}
    <Button type="submit" className="min-h-11 w-full" disabled={!ready || busy || pending}>{busy ? <Loader2 className="size-4 animate-spin" /> : <LockKeyhole className="size-4" />}{pending ? 'Confirming payment…' : busy ? 'Processing…' : ready ? `Pay £${(amount / 100).toFixed(2)}` : 'Pay by card'}</Button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {error && !ready && <Button type="button" variant="outline" onClick={() => setRetry(n => n + 1)}><RefreshCw className="size-4" />Reload card entry</Button>}
    {(pending || error && ready) && <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={() => void check()}><RefreshCw className="size-4" />Check payment status</Button>}
    <p className="flex items-center gap-2 text-xs text-muted-foreground"><LockKeyhole className="size-3.5 shrink-0" />Your card details are encrypted and never stored by BM Support.</p>
  </form>;
}