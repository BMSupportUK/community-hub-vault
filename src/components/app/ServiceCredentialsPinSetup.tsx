import { KeyRound } from "lucide-react";

export function ServiceCredentialsPinSetup({ needsSetup }: { needsSetup: boolean }) {
  if (!needsSetup) return null;
  return <aside aria-labelledby="credentials-pin-setup-title" className="min-w-0 rounded-xl border border-primary/40 bg-primary/10 p-5">
    <h2 id="credentials-pin-setup-title" className="flex items-center gap-2 font-semibold"><KeyRound aria-hidden="true" className="size-5 shrink-0 text-primary" />Set your Service Credentials PIN</h2>
    <p className="mt-3 text-sm">You haven't set a PIN yet. Choose your own 6-digit PIN, enter it in the PIN box, then select <strong>Show my logins</strong> to save it.</p>
    <p className="mt-3 text-sm text-muted-foreground">Remember this PIN — you'll use it next time you view your app login details. This is separate from your website password and BM Player installation PIN.</p>
  </aside>;
}