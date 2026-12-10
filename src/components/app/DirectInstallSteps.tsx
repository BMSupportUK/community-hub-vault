import { AppPickCards } from "@/components/app/AppDemos";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Check, Loader2, KeyRound, PartyPopper, PlayCircle, RefreshCw, Tv } from "lucide-react";
import { DirectInstallVideo } from "@/components/app/DirectInstallVideo";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createEnablerHandoff } from "@/lib/enabler-handoff.functions";
import { selfInstallHandoff } from "@/lib/enabler-handoff";
import { createDirectInstallPin, getDirectInstallPin } from "@/lib/direct-install-pin.functions";
import { createDirectInstallLink, getDirectInstallProgress, startDirectInstallSession } from "@/lib/direct-install.functions";
import { nextDirectStep } from "@/lib/direct-install";
import { directStepAccess } from "./direct-install-navigation";
import QRCode from "qrcode";
import { AccountEnablerPinSettings } from "@/components/app/AccountEnablerPinSettings";
import { Download, Monitor, Smartphone, Wifi } from "lucide-react";
import { useFileManagerRoute } from "@/hooks/use-file-manager-route";
import { FILE_MANAGER_PARTS, fileManagerRouteReady, type FileManagerPartId } from "@/lib/file-manager-route";
import { FolderOpen } from "lucide-react";
import { TV_ENABLER_URL } from "@/components/app/TvEnablerPanel";
import { DEBUG_STEPS, MAC_ENABLER_URL, WINDOWS_ENABLER_URL } from "@/components/app/SendInstallerPanel";

const STEP_TITLES = ["Already installed?", "Phone or computer", "Send with BM Support Installer", "Sign in with your PIN", "Allow unknown apps", "Website code & install"];
const PARTS = ["Turn on debugging", "Get BM Support Installer", "Send installer to Device"];
const PARTS_NEXT = ["Debugging is on — next", "I'm logged in — next", "It's on my Device — next"];
type Sender = "phone" | "windows" | "mac" | "downloader" | "filemanager";
type Progress = Awaited<ReturnType<typeof getDirectInstallProgress>>;

/** Steps the TV (or our download link) has confirmed. Index matches STEP_TITLES. */
/** The installer counts as arrived only when the TV says so: a Downloader download or BM Direct Install signing in. */
function reported(p: Progress, link: boolean): boolean[] {
  return [false, link, !!p?.downloaded_at || !!p?.signed_in_at, !!p?.signed_in_at, !!p?.permission_at, !!p?.code_at];
}

/** BM Direct Install tab: a step-by-step wizard. Steps tick automatically as the TV app reports them. */
export function DirectInstallSteps(_props: { pin?: ReactNode } = {}) {
  const sessionFn = useServerFn(startDirectInstallSession);
  const progressFn = useServerFn(getDirectInstallProgress);
  const linkFn = useServerFn(createDirectInstallLink);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const currentSession = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [answered, setAnswered] = useState<"yes" | "no" | null>(null);
  const [progress, setProgress] = useState<Progress>(null);
  const [tv, setTv] = useState<"amazon" | "android" | null>(null);
  const [showVideo, setShowVideo] = useState(false);
  const [sender, setSender] = useState<Sender | null>(null);
  const [dlUrl, setDlUrl] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [part, setPart] = useState(0);
  const [fileManagerPrepared, setFileManagerPrepared] = useState(false);
  const fmRoute = useFileManagerRoute();
  const showFm = fileManagerRouteReady(fmRoute);
  useEffect(() => { QRCode.toDataURL(TV_ENABLER_URL, { width: 320, margin: 1 }).then(setQr).catch(() => setQr(null)); }, []);

  useEffect(() => {
    if (!sessionId) return;
    let live = true;
    const poll = async () => { try { const p = await progressFn({ data: { sessionId } }); if (live && currentSession.current === sessionId) setProgress(p); } catch { /* keep last */ } };
    void poll();
    const t = setInterval(poll, 4000);
    return () => { live = false; clearInterval(t); };
  }, [progressFn, sessionId]);

  const fromTv = reported(progress, !!sender);
  const done = [...fromTv];
  if (answered) done[0] = true;
  const completed = !!progress?.completed_at;
  const preparationReady = sender !== "filemanager" || fileManagerPrepared;
  const accessible = directStepAccess(fromTv, answered, completed, preparationReady);
  const navigate = (i: number) => { if (!busy && accessible[i]) setStep(i); };

  // Jump forward only when the TV itself reports a step finished — never just because a link exists.
  // Auto-advance as soon as the TV reports the next step (e.g. unknown apps allowed → straight to the code step).
  const lastReports = useRef("");
  const reset = () => {
    currentSession.current = null;
    setSessionId(null);
    setProgress(null);
    lastReports.current = "";
    setAnswered(null);
    setTv(null);
    setSender(null);
    setFileManagerPrepared(false);
    setStep(0);
  };
  useEffect(() => {
    const key = `${fromTv.join(",")}:${preparationReady}`;
    if (lastReports.current === key) return;
    lastReports.current = key;
    if (answered) setStep((current) => {
      const next = nextDirectStep(fromTv, answered === "yes", current);
      return accessible[next] ? next : current;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromTv.join(), preparationReady]);

  const chooseSender = async (s: Sender) => {
    setBusy(true);
    try {
      const byLink = s === "downloader" || s === "filemanager";
      const run = byLink ? await linkFn() : await sessionFn();
      setDlUrl(byLink && "url" in run && run.url ? run.url.replace(/^https:\/\//, "") : null);
      currentSession.current = run.sessionId;
      setSessionId(run.sessionId);
      setProgress(null);
      lastReports.current = "";
      setSender(s);
      setFileManagerPrepared(false);
      setPart(0);
      setStep(2);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't start Direct Install."); }
    finally { setBusy(false); }
  };

  const alreadyInstalled = async () => {
    setBusy(true);
    try {
      const run = await sessionFn();
      currentSession.current = run.sessionId;
      setSessionId(run.sessionId);
        setProgress(null);
      lastReports.current = "";
      setAnswered("yes");
      setStep(3);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't start Direct Install."); }
    finally { setBusy(false); }
  };

  const Waiting = ({ text }: { text: string }) => <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" />{text}</p>;

  const TvPicker = ({ required }: { required?: boolean }) => <div className="space-y-2">
    {required && <p className="text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-500">Required — choose your device to continue</p>}
    <div className="inline-flex rounded-md border border-border p-1">
      {(["amazon", "android"] as const).map((d) => <button key={d} type="button" onClick={() => setTv(d)}
        className={`rounded px-3 py-1 text-sm ${tv === d ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{d === "amazon" ? "Amazon Fire TV" : "Android / Google TV"}</button>)}
    </div>
  </div>;

  return <div className="space-y-6">
    <p className="text-sm text-muted-foreground">BM Direct Install goes onto your Fire TV or Android TV and installs your apps there. Your Android phone, Windows computer or Mac sends it to the TV over your home Wi-Fi with BM Support Installer. No phone or computer? Use the Downloader app on the TV instead.</p>

    <ol className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {STEP_TITLES.map((t, i) => {
        if (answered === "yes" && (i === 1 || i === 2)) return null;
        const complete = done[i] || completed;
        const current = !completed && i === step;
        return <li key={t}><Button type="button" variant="ghost" disabled={busy || !accessible[i]} onClick={() => navigate(i)} className="h-auto gap-2 p-0">
          <span className={`flex size-7 items-center justify-center rounded-full border text-xs font-bold ${complete ? "border-green-600 bg-green-600 text-white" : current ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted text-muted-foreground"}`}>
            {complete ? <Check className="size-4" /> : i + 1}
          </span>
          <span className={`text-sm ${current ? "font-semibold text-foreground" : complete ? "text-foreground" : "text-muted-foreground"}`}>{t}</span>
        </Button></li>;
      })}
    </ol>

    {!completed && <div className="inline-flex rounded-md border border-border p-1" role="tablist">
      <button type="button" role="tab" aria-selected={!showVideo} onClick={() => setShowVideo(false)} className={`rounded px-3 py-1 text-sm ${!showVideo ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>Steps</button>
      <button type="button" role="tab" aria-selected={showVideo} onClick={() => setShowVideo(true)} className={`flex items-center gap-1 rounded px-3 py-1 text-sm ${showVideo ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}><PlayCircle className="size-4" />Video tutorial</button>
    </div>}

    {completed ? <section className="space-y-3 rounded-lg border border-green-600/40 bg-green-600/10 p-5 text-center">
      <PartyPopper className="mx-auto size-10 text-green-600" />
      <h3 className="text-lg font-semibold text-foreground">All done — your apps are installed</h3>
      <p className="text-sm text-muted-foreground">BM Direct Install has finished on your TV. Press Close on the TV screen.</p>
      <Button variant="outline" size="sm" disabled={busy} onClick={reset}>Start again</Button>
    </section> : showVideo && (step === 1 || step === 2) ? <section className="space-y-2">
      <h3 className="text-lg font-semibold text-foreground">Step {step + 1} · {STEP_TITLES[step]} — video</h3>
      <p className="rounded-lg border border-border bg-surface-2 p-6 text-center text-sm text-muted-foreground">The video for sending the installer with BM Support Installer isn't ready yet. Follow the written steps for now.</p>
    </section> : showVideo ? <section className="space-y-2">
      <h3 className="text-lg font-semibold text-foreground">Step {step + 1} · {STEP_TITLES[step]} — video</h3>
      <DirectInstallVideo step={step} device={tv} />
    </section> : <>

    {step === 0 && <section className="space-y-3">
      <h3 className="text-lg font-semibold text-foreground">Step 1 · Is BM Direct Install already on your TV?</h3>
      <p className="text-sm text-muted-foreground">Tell us where you're starting from and we'll show you only the steps you need.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={busy} onClick={() => { reset(); setAnswered("no"); setStep(1); }}><ArrowRight className="size-4" />No — help me install it</Button>
        <Button disabled={busy} onClick={alreadyInstalled}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}Yes — it's already installed</Button>
      </div>
      {answered === "no" && <p className="text-xs text-muted-foreground">You picked "No" — carry on from step 2 and choose your phone, Windows computer or Mac.</p>}
      {answered === "yes" && <p className="text-xs text-muted-foreground">You picked "Yes" — go to the next step to sign in on your TV with your PIN.</p>}
    </section>}

    {step === 1 && <section className="space-y-3">
      <h3 className="text-lg font-semibold text-foreground">Step 2 · What will you use to send the installer?</h3>
      <p className="text-sm text-muted-foreground">BM Support Installer sends the installer to your device over your home Wi-Fi. Pick the device you'll run it on.</p>
      <div className={`grid gap-3 sm:grid-cols-2 ${showFm ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
        {([
          { key: "phone", icon: Smartphone, title: "My Android phone", note: "Get BM Support Installer on your phone with a QR code." },
          { key: "windows", icon: Monitor, title: "My Windows computer", note: "Download BM Support Installer for Windows." },
          { key: "mac", icon: Monitor, title: "My Mac", note: "Download BM Support Installer for Mac." },
          { key: "downloader", icon: Download, title: "Downloader app on the Device", note: "No phone or computer — type a link into Downloader instead." },
          ...(showFm ? [{ key: "filemanager", icon: FolderOpen, title: "File manager on a Fire TV", note: "If Downloader won't work — check Total Commander is available for your Device, then use it with BM Support File Manager." }] as const : []),
        ] as const).map(({ key, icon: Icon, title, note }) => (
          <Button key={key} type="button" variant="outline" disabled={busy} onClick={() => chooseSender(key)}
            className={`h-auto flex-col items-start gap-2 whitespace-normal p-5 text-left ${sender === key ? "border-primary bg-primary/10" : ""}`}>
            {busy ? <Loader2 className="size-8 animate-spin text-primary" /> : <Icon className="size-8 text-primary" />}
            <span className="text-base font-semibold text-foreground">{title}</span>
            <span className="text-xs text-muted-foreground">{note}</span>
          </Button>
        ))}
      </div>
      <p className="flex items-start gap-2 text-xs text-muted-foreground"><Wifi className="mt-0.5 size-4 shrink-0" />Must be on the same Wi-Fi as the TV. iPhone isn't supported.</p>
      <Button variant="ghost" size="sm" onClick={() => setStep(0)}><ArrowLeft className="size-4" />Back</Button>
    </section>}

    {step === 2 && <section className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground">Step 3 · {sender === "downloader" ? "Get the installer with Downloader" : sender === "filemanager" ? "Get the installer with Total Commander or X-plore" : "Send the installer with BM Support Installer"}</h3>
      {sender === "filemanager" ? <FileCommanderParts part={part} setPart={setPart} url={dlUrl} fmUrl={fmRoute.fileManagerUrl}
        downloaded={done[2]} onBack={() => setStep(1)} onDone={() => { setFileManagerPrepared(true); setStep(3); }} /> : sender === "downloader" ? <>
        <div className="rounded-xl border border-border bg-card/90 p-5 shadow-lg backdrop-blur sm:p-6">
          <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
            <li>On the Device, open the app store, search for <strong className="text-foreground">Downloader</strong> (orange icon, by AFTVnews) and install it.</li>
            <li>Allow Downloader to install apps: Fire TV — <strong className="text-foreground">Settings › My Fire TV › Developer options › Install unknown apps › Downloader › On</strong>. Android / Google TV — <strong className="text-foreground">Settings › Apps › Security &amp; restrictions › Unknown sources › Downloader</strong>.</li>
            <li>Open Downloader, select the address box and type this link exactly, then press <strong className="text-foreground">Go</strong>:</li>
          </ol>
          {dlUrl ? <p className="mt-3 select-all break-all rounded-md bg-muted px-3 py-2 font-mono text-xl font-bold text-primary">{dlUrl}</p> : <p className="mt-3 text-sm text-destructive">Couldn't make your link. Go back and choose Downloader again.</p>}
          <p className="mt-2 text-xs text-muted-foreground">This link is just for you and lasts 24 hours.</p>
          <p className="mt-3 text-sm text-muted-foreground">When it finishes downloading, press <strong className="text-foreground">Install</strong>, then <strong className="text-foreground">Open</strong>. BM Direct Install opens on the Device.</p>
          {!done[2] && <div className="mt-3"><Waiting text="Waiting for the Device to download BM Direct Install…" /></div>}
        </div>
        <WizardNav onBack={() => setStep(1)} onNext={() => setStep(3)} nextLabel="It's on my Device — next" />
      </> : <TvPicker required />}
      {sender !== "downloader" && sender !== "filemanager" && tv && <>
        <ol className="grid grid-cols-4 gap-2" aria-label="Sending steps">
          {PARTS.map((t, k) => <li key={t} className="flex min-w-0 flex-col items-center gap-2 text-center">
            <div className="flex w-full items-center">
              <span className={`h-0.5 flex-1 ${k === 0 ? "opacity-0" : k <= part ? "bg-primary" : "bg-border"}`} />
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${k < part ? "border-primary bg-primary text-primary-foreground" : k === part ? "border-primary bg-background text-primary shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_20%,transparent)]" : "border-border bg-background text-muted-foreground"}`}>{k < part ? <Check className="size-4" /> : k + 1}</span>
              <span className={`h-0.5 flex-1 ${k === PARTS.length - 1 ? "opacity-0" : k < part ? "bg-primary" : "bg-border"}`} />
            </div>
            <span className={`text-xs leading-tight ${k === part ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{t}</span>
          </li>)}
        </ol>
        <div className="rounded-xl border border-border bg-card/90 p-5 shadow-lg backdrop-blur sm:p-6">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">Part {part + 1} of {PARTS.length}</p>
          {part === 0 && <>
          <p className="text-lg font-semibold text-foreground">Turn on debugging on the Device</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{DEBUG_STEPS[tv].map((t) => <li key={t}>{t}</li>)}</ul>
          </>}
          {part === 1 && <>
          <p className="text-lg font-semibold text-foreground">Get BM Support Installer {sender === "windows" ? "for Windows" : sender === "mac" ? "for Mac" : "on your phone"}</p>
          {sender === "windows" ? <div className="mt-2 space-y-2 text-sm text-muted-foreground">
            <Button asChild size="sm"><a href={WINDOWS_ENABLER_URL}><Monitor className="size-4" />Download BM Support Installer for Windows</a></Button>
            <p>Open the download and install it, then open BM Support Installer.</p>
          </div> : sender === "mac" ? <div className="mt-2 space-y-2 text-sm text-muted-foreground">
            <Button asChild size="sm"><a href={MAC_ENABLER_URL}><Monitor className="size-4" />Download BM Support Installer for Mac</a></Button>
            <p>Open the download to unzip it and drag the app into Applications. The first time, right-click the app and choose <strong className="text-foreground">Open</strong>, then Open again. If the Mac asks to find devices on your network, press Allow.</p>
          </div> : <div className="mt-2 grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            {qr ? <img src={qr} alt="QR code to download BM Support Installer for Android phones" width={140} height={140} className="rounded-md bg-card p-2" /> : <div className="size-36 animate-pulse rounded-md bg-muted" />}
            <p className="min-w-0 text-sm text-muted-foreground">Scan the code with your phone's camera, or <a href={TV_ENABLER_URL} className="text-primary underline">tap here on the phone</a>. Install it, then open BM Support Installer.</p>
          </div>}
          <p className="mt-3 text-sm text-muted-foreground">Open BM Support Installer and log in with this <strong className="text-foreground">BM Support Installer PIN</strong>:</p>
          <div className="mt-2"><AccountEnablerPinSettings /></div>
          </>}
          {part === 2 && <>
          <p className="text-lg font-semibold text-foreground">Press "Send installer to Device"</p>
          <p className="mt-2 text-sm text-muted-foreground">Pick your TV (or type its address). When the TV asks, tick <strong className="text-foreground">Always allow</strong> and press <strong className="text-foreground">Allow</strong>. BM Direct Install goes onto the TV and opens by itself.</p>
          </>}
        </div>
        <WizardNav onBack={() => (part === 0 ? setStep(1) : setPart(part - 1))} onNext={() => (part < 2 ? setPart(part + 1) : setStep(3))} nextLabel={PARTS_NEXT[part]} />
      </>}
      {sender !== "downloader" && sender !== "filemanager" && !tv && <Button variant="ghost" size="sm" onClick={() => setStep(1)}><ArrowLeft className="size-4" />Back</Button>}
    </section>}

    {step === 3 && <section className="space-y-3">
      <h3 className="text-lg font-semibold text-foreground">Step 4 · Sign in on the Device with the BM Direct Install PIN</h3>
      <p className="text-sm text-muted-foreground">Press <strong className="text-foreground">Generate PIN</strong>, then <strong className="text-foreground">Reveal</strong> and type it into BM Direct Install on your Device — not into BM Support Installer. This PIN stays valid until you press All done after installing.</p>
      <DirectPin />
      {!done[3] && <Waiting text="Waiting for BM Direct Install to sign in…" />}
      <WizardNav onBack={() => navigate(answered === "yes" ? 0 : 2)} onNext={() => navigate(4)} nextLabel="Next step" nextDisabled={!accessible[4] || busy} />
    </section>}

    {step === 4 && <section className="space-y-3">
      <h3 className="text-lg font-semibold text-foreground">Step 5 · Allow BM Direct Install to install apps</h3>
      <p className="text-sm text-muted-foreground">Your TV needs your OK once. BM Direct Install shows a <strong className="text-foreground">Take me there</strong> button that takes you straight there.</p>
      <TvPicker />
      {tv === "amazon" ? <div className="space-y-2 text-sm text-muted-foreground">
        <p>On the TV press <strong className="text-foreground">Take me there</strong>, press <strong className="text-foreground">OK</strong> to switch it ON, then press <strong className="text-foreground">Back</strong>. BM Direct Install carries on by itself.</p>
        <details><summary className="cursor-pointer text-foreground">Didn't work?</summary>
        <ol className="mt-1 list-decimal space-y-1 pl-5">
        <li>Press <strong className="text-foreground">Take me there</strong> again — each press tries the next setting.</li>
        <li>Or go to <strong className="text-foreground">Settings › My Fire TV › Developer options › Install unknown apps › BM Direct Install</strong> › ON.</li>
        <li>Already a developer? Skip activation — only switch BM Direct Install ON. If Developer options is missing: <strong className="text-foreground">Settings › My Fire TV › About</strong>, press OK on your device name 7 times, then go back.</li>
        </ol></details>
      </div> : <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        <li>Press <strong className="text-foreground">Take me there</strong> in BM Direct Install.</li>
        <li>Switch <strong className="text-foreground">Allow from this source</strong> ON. If it doesn't open: <strong className="text-foreground">Settings › Apps › Security & restrictions › Unknown sources › BM Direct Install</strong> › ON (on some TVs: <strong className="text-foreground">Settings › Device Preferences › Security & restrictions</strong>).</li>
        <li>Press <strong className="text-foreground">Back</strong> to return to BM Direct Install.</li>
      </ol>}
      {!done[4] && <Waiting text="Waiting for your TV to allow BM Direct Install…" />}
      <WizardNav onBack={() => navigate(answered === "yes" ? 3 : 2)} onNext={() => navigate(5)} nextLabel="Next step" nextDisabled={!accessible[5] || busy} />
    </section>}

    {step === 5 && <section className="space-y-3">
      <h3 className="text-lg font-semibold text-foreground">Step 6 · Choose your apps and get your website code</h3>
      <p className="text-sm text-muted-foreground">Tick your apps and get your website code. Type it into BM Direct Install, then press <strong className="text-foreground">Install</strong> for each app. This page shows All done when it's finished.</p>
      <TvPicker required />
      {tv ? <><DirectCodePicker device={tv} />
      <Waiting text={done[5] ? "Code accepted — your TV is installing your apps…" : "Waiting for your website code on the TV…"} /></>
        : <p className="text-sm text-muted-foreground">Pick your device above to load your apps.</p>}
      <WizardNav onBack={() => setStep(4)} onNext={() => setStep(5)} nextLabel="Waiting for TV" />
    </section>}
    </>}
  </div>;
}

/** Tick apps and issue a website code right here — no trip to the phone/Windows setup. */
function DirectCodePicker({ device }: { device: "amazon" | "android" }) {
  const handoffFn = useServerFn(createEnablerHandoff);
  const [apps, setApps] = useState<{ name: string; path: string }[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [code, setCode] = useState<{ code: string; expiresAt: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch("/api/public/tv-install-list").then((r) => r.json()).then((d: { apps?: { name: string; path: string }[] }) => {
      const list = d.apps ?? []; setApps(list); setPicked(new Set(list.map((a) => a.path)));
    }).catch(() => setApps([]));
  }, []);
  const make = async () => {
    setBusy(true);
    try { setCode(await handoffFn({ data: selfInstallHandoff(device, [...picked]) })); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't make a code. Try again."); }
    finally { setBusy(false); }
  };
  if (!apps) return <Loader2 aria-label="Loading apps" className="size-6 animate-spin" />;
  return <div className="space-y-3">
    {!code && <AppPickCards apps={apps} picked={picked} onToggle={(path, on) => setPicked((prev) => { const n = new Set(prev); if (on) n.add(path); else n.delete(path); return n; })} />}
    {code ? <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Type this into BM Direct Install</p>
      <p className="select-all font-mono text-4xl font-bold text-primary">{code.code.slice(0, 3)}-{code.code.slice(3)}</p>
      <Button variant="outline" size="sm" disabled={busy} onClick={make}><RefreshCw className="size-4" />Problem? Get a new code</Button>
    </div> : <Button onClick={make} disabled={busy || picked.size === 0}>{busy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}Get my website code</Button>}
  </div>;
}

/** File-manager route: one part at a time; BM Support File Manager only saves the file. */
function FileCommanderParts({ part, setPart, url, fmUrl, downloaded, onBack, onDone }: {
  part: number; setPart: (n: number) => void; url: string | null; fmUrl: string; downloaded: boolean; onBack: () => void; onDone: () => void;
}) {
  const amazon = (href: string, name: string, searchOnDevice = false) => <div className="space-y-3 text-sm text-muted-foreground">
    {searchOnDevice ? <>
      <p>On your Fire TV, open the <strong className="text-foreground">Amazon Appstore</strong>, search for <strong className="text-foreground">{name}</strong>, then press <strong className="text-foreground">Get</strong>.</p>
      <div className="space-y-2">
        <p className="text-xs">Can't find it? Open the Amazon listing as a backup:</p>
        <Button asChild variant="outline"><a href={href} target="_blank" rel="noopener noreferrer">Open {name} on Amazon</a></Button>
      </div>
    </> : <Button asChild><a href={href} target="_blank" rel="noopener noreferrer">Open {name} on Amazon</a></Button>}
    <p>On a phone or computer, sign in with the same Amazon account as your Fire TV, then choose your Fire TV under <strong className="text-foreground">Deliver to</strong>.</p>
  </div>;
  const body: Record<FileManagerPartId, ReactNode> = {
    manager: <div className="space-y-3">
      {amazon(fmUrl, "BM Support File Manager", true)}
      <p className="text-sm text-muted-foreground">It offers “Get Total Commander” and “Get X-plore” if neither app is installed, and from version 3.0 reopens by itself once one has installed. If one is unavailable on your Device, try the other.</p>
    </div>,
    commander: <div className="space-y-3">
      {amazon("https://www.amazon.co.uk/gp/mas/dl/android?p=com.ghisler.android.TotalCommander", "Total Commander")}
      {amazon("https://www.amazon.co.uk/gp/mas/dl/android?p=com.lonelycatgames.Xplore", "X-plore")}
      <p className="text-sm text-muted-foreground">Install either Total Commander or X-plore. If one is unavailable for your Device, try the other. If neither is available, go back and choose BM Support Installer on your phone or computer.</p>
    </div>,
    allow: <div className="space-y-2 text-sm text-muted-foreground">
      <p>Before sending BM Direct Install to the Device, go to <strong className="text-foreground">Settings › My Fire TV › Developer options › Install unknown apps</strong>.</p>
      <p>Switch <strong className="text-foreground">Total Commander › On</strong> or <strong className="text-foreground">X-plore › On</strong>, matching the app you installed.</p>
      <p>If Developer options is missing: <strong className="text-foreground">Settings › My Fire TV › About</strong>, press OK on your Device name 7 times, then go back.</p>
    </div>,
    send: <div className="space-y-2 text-sm text-muted-foreground">
      <p>Open <strong className="text-foreground">BM Support File Manager</strong> on the Device, choose <strong className="text-foreground">BM Support download</strong> and enter this code:</p>
      {url ? <p className="select-all rounded-md bg-muted px-3 py-2 font-mono text-3xl font-bold tracking-widest text-primary">{url.replace(/\/+$/, "").split("/").pop()?.toUpperCase()}</p> : <p className="text-destructive">Couldn't make your code. Go back and choose the file manager option again.</p>}
      <p className="text-xs">This code is just for you and lasts 24 hours. The file saves to <strong className="text-foreground">My downloads</strong>.</p>
      {!downloaded && <p className="flex items-center gap-2 text-xs"><Loader2 className="size-3 animate-spin" />Waiting for the Device to download BM Direct Install…</p>}
    </div>,
    install: <p className="text-sm text-muted-foreground">In <strong className="text-foreground">BM Support File Manager › My downloads</strong>, press <strong className="text-foreground">Open with</strong> on the file, then <strong className="text-foreground">Open Total Commander</strong> or <strong className="text-foreground">Open X-plore</strong>. From version 3.0 it opens at the folder for you; if it starts somewhere else, go to <strong className="text-foreground">Internal shared storage › Download › BM File Manager</strong>. Choose the <strong className="text-foreground">BM Direct Install</strong> file, press <strong className="text-foreground">Install</strong>, then <strong className="text-foreground">Open</strong>. Continue to the next step to sign in with your PIN.</p>,
  };
  const currentPart = FILE_MANAGER_PARTS[part] ?? FILE_MANAGER_PARTS[0];
  return <div className="space-y-4">
    <ol className="grid grid-cols-5 gap-2" aria-label="File manager steps">
      {FILE_MANAGER_PARTS.map((item, k) => <li key={item.id} className="flex min-w-0 flex-col items-center gap-2 text-center">
        <span className={`flex size-9 items-center justify-center rounded-full border-2 text-sm font-bold ${k < part ? "border-primary bg-primary text-primary-foreground" : k === part ? "border-primary text-primary ring-4 ring-primary/20" : "border-border text-muted-foreground"}`}>{k < part ? <Check className="size-4" /> : k + 1}</span>
        <span className={`text-xs ${k === part ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{item.label}</span>
      </li>)}
    </ol>
    <div className="rounded-xl border border-border bg-card/90 p-5 shadow-lg backdrop-blur sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">Part {part + 1} of {FILE_MANAGER_PARTS.length}</p>
      <p className="mb-3 text-lg font-semibold text-foreground">{currentPart.label}</p>
      {body[currentPart.id]}
    </div>
    <WizardNav onBack={() => (part === 0 ? onBack() : setPart(part - 1))} onNext={() => (part === FILE_MANAGER_PARTS.length - 1 ? onDone() : setPart(part + 1))}
      nextLabel={currentPart.next} nextDisabled={currentPart.id === "send" && !downloaded} />
  </div>;
}

function WizardNav({ onBack, onNext, nextLabel, nextDisabled }: { onBack: () => void; onNext: () => void; nextLabel: string; nextDisabled?: boolean }) {
  return <div className="flex flex-wrap gap-2 pt-1">
    <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="size-4" />Back</Button>
    <Button size="sm" onClick={onNext} disabled={nextDisabled}>{nextLabel}<ArrowRight className="size-4" /></Button>
  </div>;
}

/** Completion-bound PIN; Reveal never replaces it. */
function DirectPin() {
  const getFn = useServerFn(getDirectInstallPin);
  const createFn = useServerFn(createDirectInstallPin);
  const [expires, setExpires] = useState<string | null>(null);
  const [pin, setPin] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { void getFn({ data: {} }).then((r) => setExpires(r.expires_at)).catch(() => {}); }, [getFn]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = expires ? new Date(expires).getTime() - now : 0;
  const active = left > 0;
  useEffect(() => { if (!active) setPin(null); }, [active]);
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't get your PIN."); } finally { setBusy(false); } };
  const generate = () => run(async () => { const r = await createFn(); setExpires(r.expires_at); setPin(null); });
  const reveal = () => run(async () => { const r = await getFn({ data: { reveal: true } }); setExpires(r.expires_at); setPin("pin" in r && r.pin ? r.pin : null); });
  return <div className="space-y-3 rounded-lg border border-border bg-card p-4">
    <div className="flex items-center gap-2 text-sm font-medium text-foreground"><KeyRound className="h-4 w-4" /> BM Direct Install PIN</div>
    {active
      ? <p className="font-mono text-3xl tracking-[0.4em] text-foreground">{pin ?? "••••••"}</p>
      : <p className="text-sm text-muted-foreground">No PIN yet{expires ? " — your last one has run out" : ""}. Press Generate PIN.</p>}
    {active && <p className="text-xs text-muted-foreground">Valid until you press All done on your TV. New PIN cancels this PIN and its saved sign-in.</p>}
    <div className="flex flex-wrap gap-2">
      <Button onClick={generate} disabled={busy} variant={active ? "outline" : "default"}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} {active ? "New PIN" : "Generate PIN"}</Button>
      {active && <Button onClick={reveal} disabled={busy || !!pin} variant="secondary">Reveal PIN</Button>}
    </div>
  </div>;
}
