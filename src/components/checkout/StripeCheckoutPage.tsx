import { useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { ArrowLeft, Lock } from "lucide-react";
import { getStripe } from "@/lib/stripe";

/**
 * Full-page Stripe checkout shown over the secure order. A finished card
 * payment calls onComplete and the customer lands back on their order without
 * leaving the page; bank approvals come back through the session's return_url.
 */
export function StripeCheckoutPage({ clientSecret, title, onClose, onComplete }: { clientSecret: string; title: string; onClose: () => void; onComplete: () => void }) {
  const back = useRef<HTMLButtonElement>(null);
  const done = useRef(onComplete);
  done.current = onComplete;
  // The provider refuses a changed client secret, so options stay stable for this mount.
  const options = useMemo(() => ({ fetchClientSecret: () => Promise.resolve(clientSecret), onComplete: () => done.current() }), [clientSecret]);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    back.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [onClose]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[200] flex flex-col bg-white text-neutral-900">
      <header className="shrink-0 border-b border-neutral-200 bg-white">
        <div className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <button ref={back} type="button" onClick={onClose} className="inline-flex min-w-0 items-center gap-2 rounded-md text-sm font-semibold text-neutral-700 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900">
            <ArrowLeft className="size-4 shrink-0" /> <span className="truncate">Back to your order</span>
          </button>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-neutral-500"><Lock className="size-3.5" /> BM Support · Secure payment</span>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div id="stripe-checkout" className="mx-auto w-full max-w-5xl px-2 py-4 sm:px-4 sm:py-8">
          <EmbeddedCheckoutProvider key={clientSecret} stripe={getStripe()} options={options}>
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        </div>
      </div>
    </div>,
    document.body,
  );
}
