import { useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Download, KeyRound, Loader2, PartyPopper, Tv } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createDesktopInstallPin, getDesktopInstallStatus } from "@/lib/desktop-player-install.functions";
import { desktopNextPart, desktopPartLocked, desktopParts, type DesktopInstallStatus, type DesktopPlatform } from "@/lib/desktop-player-install";

const strong = (t: string) => <strong className="text-foreground">{t}</strong>;
type Pin = Awaited<ReturnType<typeof createDesktopInstallPin>>;
const NONE: DesktopInstallStatus = { downloaded: false, pinAccepted: false };

/** Windows/Mac BM Player guide: one part at a time, moving on when the download starts and when the website PIN is accepted. */
export function DesktopPlayerInstallSteps({ platform, version }: { platform: DesktopPlatform; version: string | null }) {
  const pinFn = useServerFn(createDesktopInstallPin);
  const statusFn = useServerFn(getDesktopInstallStatus);
  const parts = desktopParts(platform);
  const [part, setPart] = useState(0);
  const [pin, setPin] = useState<Pin | null>(null);
  const [status, setStatus] = useState<DesktopInstallStatus>(NONE);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const moved = useRef<string>("");
  const current = parts[part] ?? parts[0];
  const mac = platform === "mac";
  const name = mac ? "Mac" : "Windows";
  const path = `/api/public/player-${platform}`;

  const pinId = pin?.id ?? null;
  useEffect(() => {
    if (!pinId || done) return;
    let live = true;
    const poll = async () => { try { const s = await statusFn({ data: { id: pinId } }); if (live) setStatus(s); } catch { /* keep last */ } };
    void poll();
    const t = setInterval(poll, 4000);
    return () => { live = false; clearInterval(t); };
  }, [statusFn, pinId, done]);

  // Each report moves the guide on once, and only from the part it belongs to; an accepted PIN finishes it.
  useEffect(() => {
    if (!pinId || done) return;
    if (status.pinAccepted) { setDone(true); return; }
    const key = `${pinId}:${current.id}`;
    const next = desktopNextPart(current.id, part, status);
    if (next !== part && moved.current !== key) { moved.current = key; setPart(next); }
  }, [pinId, done, status, current.id, part]);

  const makePin = async () => {
    const next = await pinFn({ data: { platform } });
    setPin(next);
    setStatus(NONE);
    moved.current = "";
    return next;
  };
  const download = async () => {
    setBusy(true);
    try {
      const next = pin ?? await makePin();
      window.location.assign(`${path}?g=${encodeURIComponent(next.id)}`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't start the download. Try again."); }
    finally { setBusy(false); }
  };
  const newPin = async () => {
    setBusy(true);
    try { await makePin(); setStatus((s) => ({ ...s, downloaded: true })); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't make a new PIN. Try again."); }
    finally { setBusy(false); }
  };
  const reset = () => { setPart(0); setPin(null); setStatus(NONE); setDone(false); moved.current = ""; };

  if (done) return <section role="status" aria-label="Installation confirmed" className="space-y-3 rounded-lg border border-green-600/40 bg-green-600/10 p-5 text-center">
    <PartyPopper className="mx-auto size-10 text-green-600" />
    <h3 className="text-lg font-semibold text-foreground">BM Player installed</h3>
    <p className="text-sm text-muted-foreground">{status.pinAccepted ? `Your PIN was accepted on your ${mac ? "Mac" : "PC"}.` : "You're updating BM Player, so no PIN was needed."} Open BM Player to see your device code, then link it below.</p>
    <div className="flex flex-wrap justify-center gap-2">
      <Button asChild size="sm"><Link to="/send-to-app"><Tv className="size-4" />Go to Link Device</Link></Button>
      <Button variant="ghost" size="sm" onClick={reset}>Start again</Button>
    </div>
  </section>;

  const pinBox = pin && <div>
    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Your website PIN</p>
    <p aria-label={`Your website PIN is ${pin.pin.split("").join(" ")}`} className="inline-block select-all rounded-md border-2 border-primary bg-muted px-4 py-2 font-mono text-4xl font-bold tracking-[0.25em] text-primary">{pin.pin}</p>
  </div>;
  const body: Record<(typeof parts)[number]["id"], ReactNode> = {
    download: <div className="space-y-3 text-sm text-muted-foreground">
      <p>Press the button. BM Player{version ? ` ${version}` : ""} saves to your {strong("Downloads")} folder.</p>
      <Button size="sm" disabled={busy} onClick={download}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}Download for {name}</Button>
      <p className="flex items-center gap-2 text-xs">{status.downloaded ? <><Check className="size-3 text-green-600" />The website has seen your download start.</> : pin ? <><Loader2 className="size-3 animate-spin" />Waiting for the download to start — this page moves on by itself.</> : "The next part opens when the download starts."}</p>
    </div>,
    open: mac ? <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
      <li>Open the downloaded zip.</li>
      <li>Drag {strong("BM Player")} into {strong("Applications")}.</li>
      <li>First time only: right-click BM Player and choose {strong("Open")}, then {strong("Open")} again.</li>
      <li>BM Player opens and asks for your website PIN.</li>
    </ol> : <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
      <li>Open {strong("BM-Player-Windows")} from your Downloads folder.</li>
      <li>Windows may show a security warning — choose {strong("More info")}, then {strong("Run anyway")}.</li>
      <li>Press {strong("Next")} on the welcome screen. The installer asks for your website PIN.</li>
    </ol>,
    pin: <div className="space-y-3 text-sm text-muted-foreground">
      <p>{mac ? "Type this PIN into BM Player, then press " : "Type this PIN into the installer, then press "}{strong(mac ? "Continue" : "Next")}. {mac ? "BM Player will not open without it." : "BM Player will not install without it."}</p>
      {pinBox}
      <p className="flex items-center gap-2 text-xs"><Loader2 className="size-3 animate-spin" />Waiting for the PIN to be entered on your {mac ? "Mac" : "PC"} — this page moves on by itself.</p>
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-xs">Just for you — lasts 24 hours. Your {mac ? "Mac" : "PC"} needs to be online.</p>
        <Button variant="outline" size="sm" disabled={busy} onClick={newPin}><KeyRound className="size-4" />Make a new PIN</Button>
      </div>
    </div>,
  };

  return <section className="space-y-4">
    <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${parts.length}, minmax(0, 1fr))` }} aria-label="Install parts">
      {parts.map((item, k) => <li key={item.id} className="flex min-w-0 flex-col items-center gap-2 text-center">
        <div className="flex w-full items-center">
          <span className={`h-0.5 flex-1 ${k === 0 ? "opacity-0" : k <= part ? "bg-primary" : "bg-border"}`} />
          <span className={`flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${k < part ? "border-primary bg-primary text-primary-foreground" : k === part ? "border-primary bg-background text-primary ring-4 ring-primary/20" : "border-border bg-background text-muted-foreground"}`}>{k < part ? <Check className="size-4" /> : k + 1}</span>
          <span className={`h-0.5 flex-1 ${k === parts.length - 1 ? "opacity-0" : k < part ? "bg-primary" : "bg-border"}`} />
        </div>
        <span className={`text-xs leading-tight ${k === part ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{item.label}</span>
      </li>)}
    </ol>
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">Part {part + 1} of {parts.length}</p>
      <p className="mb-3 text-lg font-semibold text-foreground">{current.label}</p>
      {body[current.id]}
    </div>
    <div className="flex flex-wrap gap-2">
      {part > 0 && <Button variant="ghost" size="sm" onClick={() => setPart(part - 1)}><ArrowLeft className="size-4" />Back</Button>}
      <Button size="sm" disabled={desktopPartLocked(current.id, status)} onClick={() => (part === parts.length - 1 ? setDone(true) : setPart(part + 1))}>{current.next}<ArrowRight className="size-4" /></Button>
    </div>
    {part > 0 && <p className="text-xs text-muted-foreground">Updating BM Player you already have on this {mac ? "Mac" : "PC"}? It won't ask for a PIN. <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={() => setDone(true)}>I'm only updating</button></p>}
  </section>;
}
