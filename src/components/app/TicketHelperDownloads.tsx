import { type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download, Loader2, Monitor, Send, Smartphone } from "lucide-react";
import QRCode from "react-qr-code";
import { useQuery } from "@tanstack/react-query";
import helpBg from "@/assets/remote-setup-help-bg.jpg";
import { normalizeHelperCode, validateHelperCode } from "@/lib/ticket-helper-setup";

/** Presentation only: switching tabs never confirms or resets ticket setup. */
export function TicketHelperSetupTabs({
  children,
  pending = false,
  onSendToStaff,
}: {
  children: ReactNode;
  pending?: boolean;
  onSendToStaff?: (helperCode: string) => Promise<void>;
}) {
  const [legacy, setLegacy] = useState(false);
  const id = useId();
  return <div className="space-y-5">
    <div role="tablist" aria-label="Remote setup options" className="flex flex-wrap gap-2">
      <button type="button" role="tab" id={`${id}-downloads-tab`} aria-controls={`${id}-downloads`} aria-selected={!legacy} onClick={() => setLegacy(false)} className={`rounded-lg border px-4 py-2 text-sm font-semibold ${!legacy ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"}`}><Download className="mr-2 inline size-4" />Helper Activator</button>
      <button type="button" role="tab" id={`${id}-setup-tab`} aria-controls={`${id}-setup`} aria-selected={legacy} onClick={() => setLegacy(true)} className={`rounded-lg border px-4 py-2 text-sm font-semibold ${legacy ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground"}`}>Legacy Installer steps</button>
    </div>
    <div id={`${id}-downloads`} role="tabpanel" aria-labelledby={`${id}-downloads-tab`} hidden={legacy}><TicketHelperDownloads pending={pending} onSendToStaff={onSendToStaff} /></div>
    <div id={`${id}-setup`} role="tabpanel" aria-labelledby={`${id}-setup-tab`} hidden={!legacy}>{children}</div>
  </div>;
}

/** Reads the live release so the page always names the version the link downloads. */
function ActivatorVersion({ platform }: { platform: "windows" | "mac" | "android" }) {
  const release = useQuery({
    queryKey: ["helper-activator-release", platform],
    queryFn: async () => {
      const response = await fetch(`/api/public/helper-activator/${platform}?info=1`);
      if (!response.ok) throw new Error("Release unavailable");
      return response.json() as Promise<{ version: string }>;
    },
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });
  return <>{release.data?.version ? `version ${release.data.version}` : "latest version"}</>;
}

const ANDROID_HELPER_URL = "https://bmsupport.uk/api/public/helper-activator/android";

export function TicketHelperDownloads({
  pending = false,
  onSendToStaff,
}: {
  pending?: boolean;
  onSendToStaff?: (helperCode: string) => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const submitReady = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSendToStaff || sending) return;
    const checked = validateHelperCode(code, !pending);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setError(null);
    setSending(true);
    try {
      await onSendToStaff(checked.code);
      if (!pending) setCode("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't connect your Device. Try again.");
    } finally {
      setSending(false);
    }
  };

  const codeForm = onSendToStaff && <form onSubmit={(e) => void submitReady(e)} className="space-y-3 rounded-xl border border-primary/40 bg-card/95 p-5">
      <h3 className="text-lg font-semibold">{pending ? "Ready to send your ticket to staff?" : "Connect your Device or enter a new code"}</h3>
      <p className="text-sm text-muted-foreground">{pending ? "Once BM Remote Helper is open on your Device and showing its six-digit code, type the code and send your ticket to our staff. The code connects your Device to this ticket so staff can see it straight away. Downloading the app alone does not send your ticket." : "Type the six-digit code BM Remote Helper is showing on your Device now. Staff are alerted straight away; keep BM Remote Helper open until they connect. If the code on your Device has changed, type the new one here — it replaces the old code."}</p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1 sm:w-64">
          <label htmlFor="helper-code-input" className="text-sm font-medium">{pending ? "Six-digit code on your Device (optional)" : "Six-digit code on your Device"}</label>
          <Input id="helper-code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="e.g. 123456" value={code} onChange={(e) => { setCode(normalizeHelperCode(e.target.value)); setError(null); }} />
        </div>
        <Button type="submit" disabled={sending} className="sm:shrink-0">
          {sending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Send className="mr-2 size-4" />}
          {pending ? (sending ? "Sending ticket…" : "Send ticket to staff") : (sending ? "Connecting…" : "Connect my Device")}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    </form>;

  return <div className="relative isolate -m-3 min-h-[calc(100dvh-10rem)] overflow-hidden p-4 text-foreground sm:-m-5 sm:p-6">
    <img src={helpBg} alt="" aria-hidden="true" loading="lazy" width={1920} height={1088} className="pointer-events-none absolute inset-0 -z-20 size-full object-cover" />
    <div className="pointer-events-none absolute inset-0 -z-10 bg-background/85" aria-hidden="true" />
    <section className="mx-auto max-w-6xl space-y-5">
    <header className="space-y-2">
      <h2 className="flex items-center gap-2 text-2xl font-bold"><Monitor className="size-6 shrink-0" />Activate BM Remote Helper</h2>
      <p className="text-sm text-muted-foreground">Download BM Helper Activator onto your Windows PC, Mac or Android phone — not onto your Device. Choose your Device inside the Activator app, not on this website. It sets up BM Remote Helper and staff remote control on your Device without an Installer PIN or website code.</p>
    </header>
    {!pending && codeForm}
    <div className="grid gap-4 md:grid-cols-3">
      <article className="flex flex-col space-y-3 rounded-xl border border-border bg-card/90 p-5">
        <h3 className="text-lg font-semibold">Windows</h3>
        <p className="text-sm text-muted-foreground">Windows 10 / 11 · 64-bit · <ActivatorVersion platform="windows" /></p>
        <Button asChild className="w-full"><a href="/api/public/helper-activator/windows" download><Download className="mr-2 size-4" />Download for Windows</a></Button>
        <p className="text-xs text-muted-foreground">Unsigned: Windows may show an unknown-publisher warning. Check the file is from BM Support; choose More info → Run anyway if you trust it.</p>
      </article>
      <article className="flex flex-col space-y-3 rounded-xl border border-border bg-card/90 p-5">
        <h3 className="text-lg font-semibold">Mac</h3>
        <p className="text-sm text-muted-foreground">macOS 12 or later · Intel and Apple Silicon · <ActivatorVersion platform="mac" /></p>
        <Button asChild className="w-full"><a href="/api/public/helper-activator/mac" download><Download className="mr-2 size-4" />Download for Mac</a></Button>
        <p className="text-xs text-muted-foreground">Extract the ZIP, then right-click BM Helper Activator → Open on first use. Not Apple-notarised; managed Macs may block it. Do not disable system security.</p>
      </article>
      <article className="flex flex-col space-y-3 rounded-xl border border-border bg-card/90 p-5">
        <h3 className="flex items-center gap-2 text-lg font-semibold"><Smartphone className="size-5 shrink-0" />Android phone</h3>
        <p className="text-sm text-muted-foreground">Android 7 or later · <ActivatorVersion platform="android" /></p>
        <div className="mx-auto rounded-lg bg-white p-3"><QRCode value={ANDROID_HELPER_URL} size={176} level="M" role="img" aria-label="QR code to download BM Helper Activator for Android" /></div>
        <p className="text-center text-sm text-muted-foreground">Scan with your Android phone’s camera to download BM Helper Activator.</p>
        <Button asChild variant="outline" className="w-full"><a href="/api/public/helper-activator/android" download><Download className="mr-2 size-4" />Download on this phone</a></Button>
        <p className="text-xs text-muted-foreground">Devices that require wireless pairing must be paired from Windows or Mac first.</p>
      </article>
    </div>
    <div className="space-y-3 rounded-xl border border-border bg-card/90 p-5 text-sm">
      <h3 className="text-lg font-semibold">How to set up your Device</h3>
      <ol className="list-decimal space-y-2 pl-5">
        <li>Keep your phone or computer and Device on the same home Wi-Fi network.</li>
        <li>Open <strong>BM Helper Activator</strong>, select your Device type (Amazon Fire TV or Android / Google TV) and follow its debugging instructions.</li>
        <li>Find or enter your Device’s IP address, press <strong>Activate BM Remote Helper</strong>, and choose <strong>Allow</strong> on your Device when asked.</li>
        <li>Once control is verified, <strong>BM Remote Helper</strong> opens on your Device and shows a <strong>six-digit code</strong>. Keep it open on screen.</li>
        <li>{pending ? "Send your ticket to staff below with your six-digit code, then approve screen sharing on your Device when staff connect." : "Type your six-digit code in the box at the top of this page to connect your Device to this ticket, then approve screen sharing on your Device when staff connect."}</li>
      </ol>
      {!pending && <p className="text-muted-foreground">Downloading does not confirm this ticket’s setup or start a staff connection. Type your six-digit BM Remote Helper code in the box at the top of this page to connect your Device to this ticket, and again whenever your Device shows a new code. Legacy Installer steps remain available above.</p>}
    </div>
    {pending && codeForm}
  </section>
  </div>;
}