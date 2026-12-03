import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Ban, CheckCircle, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/renewal-cancel/$token')({
  head: () => ({ meta: [
    { title: 'Cancel your renewal | BM Support' },
    { name: 'description', content: 'Securely confirm cancellation of your pending BM Support renewal order.' },
    { property: 'og:title', content: 'Cancel your renewal | BM Support' },
    { property: 'og:description', content: 'Securely confirm cancellation of your pending BM Support renewal order.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
    { name: 'robots', content: 'noindex, nofollow' }, { name: 'referrer', content: 'no-referrer' },
  ] }), component: CancellationPage,
});
type Result = { state: 'ready' | 'cancelled' | 'unavailable' | 'payment_check' | 'error'; ref?: string };
function CancellationPage() {
  const { token } = Route.useParams();
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    setResult(null);
    fetch(`/api/public/renewal-cancel?token=${encodeURIComponent(token)}`).then(r => r.json()).then((data: Result) => { if (active) setResult(data); }).catch(() => { if (active) setResult({ state: 'error' }); });
    return () => { active = false; };
  }, [token]);
  const confirm = async () => {
    setBusy(true);
    try {
      const response = await fetch('/api/public/renewal-cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, confirm: true }) });
      setResult(await response.json());
    } catch { setResult({ state: 'error' }); }
    finally { setBusy(false); }
  };
  return <main className="min-h-dvh bg-background text-foreground flex items-center justify-center px-5 py-10">
    <section className="w-full max-w-lg space-y-6 text-center">
      <p className="font-display text-xl font-bold">BM Support</p>
      {result?.state === 'cancelled' ? <CheckCircle className="mx-auto size-12 text-primary" /> : <Ban className="mx-auto size-12 text-muted-foreground" />}
      <h1 className="text-2xl font-bold">{result?.state === 'cancelled' ? 'Renewal order cancelled' : 'Cancel your renewal'}</h1>
      {!result && <p className="text-muted-foreground">Checking your link…</p>}
      {result?.ref && <p className="font-semibold">{result.ref}</p>}
      {result?.state === 'ready' && <>
        <p className="text-muted-foreground">Are you sure you don’t want to renew? This cancels your pending order only. Your current subscription stays unchanged.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="outline" asChild><Link to="/">Keep my order</Link></Button>
          <Button variant="destructive" disabled={busy} onClick={() => void confirm()}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <Ban className="size-4" />}Confirm cancellation</Button>
        </div>
      </>}
      {result?.state === 'cancelled' && <p>Your pending order is closed. Your current subscription has not been changed.</p>}
      {result?.state === 'unavailable' && <p className="text-muted-foreground">This link has expired or this order is no longer pending. Nothing has been changed.</p>}
      {result?.state === 'payment_check' && <p className="text-muted-foreground">This order has a payment or invoice to check first. Please contact us before cancelling.</p>}
      {result?.state === 'error' && <p className="text-destructive">We couldn’t check your order. Please try again later.</p>}
      {result && result.state !== 'ready' && <Button variant="outline" asChild><Link to="/">Return home</Link></Button>}
      <p className="text-sm text-muted-foreground"><a href="mailto:support@bmsupport.uk" className="underline">support@bmsupport.uk</a></p>
    </section>
  </main>;
}