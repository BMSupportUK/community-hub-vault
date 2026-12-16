import { useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Download, FolderOpen, KeyRound, Loader2, PartyPopper, RefreshCw, Tv } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InstallUnknownAppsHelp } from "./InstallUnknownAppsHelp";
import { listMyAppTransfers } from "@/lib/app-transfer.functions";
import { checkPlayerInstallOpened, createPlayerInstallLink } from "@/lib/player-install.functions";
import { createDesktopInstallPin, getDesktopInstallStatus } from "@/lib/desktop-player-install.functions";
import {
  DOWNLOADER_PARTS, playerDownloadFinished, playerDownloadSeen, playerDownloaderAddress, playerPartLocked, playerNextPart, playerInstallLinkedDevices, playerInstallSubscriptionActive, type PlayerInstallMethod,
} from "@/lib/player-install";
import { FILE_MANAGER_PARTS, fileManagerRouteReady } from "@/lib/file-manager-route";
import downloaderAllowPrompt from "@/assets/downloader-allow-prompt.png.asset.json";
import { useFileManagerRoute } from "@/hooks/use-file-manager-route";
import { useAccountProfiles } from "./AccountProfiles";
import { supabase } from "@/integrations/supabase/client";
import type { PlayerDevice } from "@/hooks/use-player-devices";

const STEP_TITLES = ["Choose how to install", "Install BM Player", "BM Player installed"];
type InstallLink = Awaited<ReturnType<typeof createPlayerInstallLink>>;
type InstallPin = { id: string; pin: string };
type Transfer = Awaited<ReturnType<typeof listMyAppTransfers>>[number];
const strong = (t: string) => <strong className="text-foreground">{t}</strong>;

/** BM Player downloads on the Device: Downloader for Amazon/Android; File Manager for Amazon Fire TV only. */
export function PlayerInstallSteps() {
  const { userId, activeProfile, loaded: profileLoaded } = useAccountProfiles();
  const { data: linkedDevices = [] } = useQuery({
    queryKey: ["player-install-linked-devices", userId, activeProfile?.id ?? null],
    enabled: Boolean(userId && activeProfile && profileLoaded),
    queryFn: async () => {
      if (!userId || !activeProfile) return [];
      const { data, error } = await supabase.from("player_devices")
        .select("id, name, platform, linked_at, credential_id, iptv_username")
        .eq("user_id", userId).in("platform", ["android", "firetv"])
        .not("linked_at", "is", null);
      if (error) throw error;
      return playerInstallLinkedDevices((data ?? []) as PlayerDevice[], activeProfile);
    },
    refetchInterval: 5000,
    gcTime: 0,
  });
  const readyToWatch = playerInstallSubscriptionActive(activeProfile?.expiryAt ?? null);
  const linkFn = useServerFn(createPlayerInstallLink);
  const transfersFn = useServerFn(listMyAppTransfers);
  const openedFn = useServerFn(checkPlayerInstallOpened);
  const pinFn = useServerFn(createDesktopInstallPin);
  const pinStatusFn = useServerFn(getDesktopInstallStatus);
  const fmRoute = useFileManagerRoute();
  const showFm = fileManagerRouteReady(fmRoute);
  const [step, setStep] = useState(0);
  const [method, setMethod] = useState<PlayerInstallMethod | null>(null);
  const [part, setPart] = useState(0);
  const [link, setLink] = useState<InstallLink | null>(null);
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);
  const advancedTransfer = useRef<string | null>(null);
  const advancedOpened = useRef<string | null>(null);
  const advancedPin = useRef<string | null>(null);
  const [installPin, setInstallPin] = useState<InstallPin | null>(null);
  const [pinAccepted, setPinAccepted] = useState(false);

  const transferId = link?.transferId ?? null;
  useEffect(() => {
    if (!transferId || step !== 1) return;
    let live = true;
    const poll = async () => {
      try { const rows = await transfersFn(); if (live) setTransfer(rows.find((r) => r.id === transferId) ?? null); } catch { /* keep last */ }
    };
    void poll();
    const t = setInterval(poll, 4000);
    return () => { live = false; clearInterval(t); };
  }, [transfersFn, transferId, step]);

  const makeLink = async () => {
    const next = await linkFn();
    setLink(next);
    setTransfer(null);
    setOpened(false);
  };
  // The website PIN is typed into BM Player itself the first time it opens on the Device.
  const makePin = async () => {
    const next = await pinFn({ data: { platform: "android" } });
    setInstallPin({ id: next.id, pin: next.pin });
    setPinAccepted(false);
  };
  const pinId = installPin?.id ?? null;
  useEffect(() => {
    if (!pinId || pinAccepted || step !== 1) return;
    let live = true;
    const poll = async () => {
      try { const r = await pinStatusFn({ data: { id: pinId } }); if (live && r.pinAccepted) setPinAccepted(true); } catch { /* keep waiting */ }
    };
    void poll();
    const t = setInterval(poll, 4000);
    return () => { live = false; clearInterval(t); };
  }, [pinStatusFn, pinId, pinAccepted, step]);
  const choose = async (m: PlayerInstallMethod) => {
    setBusy(true);
    try {
      await Promise.all([makeLink(), makePin()]);
      setMethod(m);
      setPart(0);
      setStep(1);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't make your download code. Try again."); }
    finally { setBusy(false); }
  };
  const newCode = async () => {
    setBusy(true);
    try { await makeLink(); } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't make a new code. Try again."); }
    finally { setBusy(false); }
  };
  const newPin = async () => {
    setBusy(true);
    try { await makePin(); } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't make a new PIN. Try again."); }
    finally { setBusy(false); }
  };
  const reset = () => { setStep(0); setMethod(null); setPart(0); setLink(null); setTransfer(null); setOpened(false); setInstallPin(null); setPinAccepted(false); };

  const seen = playerDownloadSeen(transfer);
  const finished = playerDownloadFinished(transfer);
  const parts = method === "filemanager" ? FILE_MANAGER_PARTS : DOWNLOADER_PARTS;
  const current = parts[part] ?? parts[0];
  useEffect(() => {
    if (!finished || !transferId || advancedTransfer.current === transferId) return;
    advancedTransfer.current = transferId;
    if (step === 1) setPart(playerNextPart(current.id, part, finished));
  }, [step, current.id, part, finished, transferId]);
  // BM Player accepting the website PIN finishes the guide by itself, from whichever part is showing.
  useEffect(() => {
    if (!pinAccepted || !pinId || step !== 1 || advancedPin.current === pinId) return;
    advancedPin.current = pinId;
    setStep(2);
  }, [pinAccepted, pinId, step]);
  // Once the download has begun, watch for BM Player opening on the same connection and move on to the PIN part by itself.
  useEffect(() => {
    if (!transferId || !seen || opened || step !== 1) return;
    let live = true;
    const poll = async () => {
      try { const r = await openedFn({ data: { transferId } }); if (live && r.opened) setOpened(true); } catch { /* keep waiting */ }
    };
    void poll();
    const t = setInterval(poll, 5000);
    return () => { live = false; clearInterval(t); };
  }, [openedFn, transferId, seen, opened, step]);
  useEffect(() => {
    if (!opened || !transferId || step !== 1 || current.id !== "install" || advancedOpened.current === transferId) return;
    advancedOpened.current = transferId;
    setPart(playerNextPart(current.id, part, false, false, true));
  }, [opened, transferId, step, current.id, part]);
  // Later steps open only once the one before is finished; finished steps stay open to revisit.
  const reachable = [true, !!method && !!link, step === 2];

  const downloadState = <div className="space-y-2"><p className="flex items-center gap-2 text-xs text-muted-foreground">
    {finished ? <><Check className="size-3 text-green-600" />BM Player has downloaded to the Device.</>
      : seen ? <><Loader2 className="size-3 animate-spin" />The Device is downloading BM Player…</>
      : <><Loader2 className="size-3 animate-spin" />Waiting for the Device to start the download…</>}
  </p>
    {seen && !finished && <p className="text-xs text-muted-foreground">The website has detected the download{transfer?.totalBytes ? ` (${Math.min(100, Math.floor(transfer.bytes / transfer.totalBytes * 100))}%)` : ""}. If the Device already shows it finished, press “It's downloaded — next”.</p>}
  </div>;
  const codeNote = <div className="flex flex-wrap items-center gap-3">
    <p className="text-xs text-muted-foreground">Just for you — lasts 24 hours.</p>
    <Button variant="outline" size="sm" disabled={busy} onClick={newCode}><RefreshCw className="size-4" />Problem? Get a new code</Button>
  </div>;
  const pinBody = <div className="space-y-3 text-sm text-muted-foreground">
    <p>After a {strong("fresh install or reinstall")}, BM Player shows {strong("Enter your website PIN")}. Type these six digits with the remote and press {strong("OK")}.</p>
    <p className="rounded-md border border-border bg-background/70 p-3 text-sm text-foreground">Updating BM Player? You do not need a PIN. Open the updated app and continue below.</p>
    {installPin && <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Your website PIN</p>
      <p aria-label={`Your website PIN is ${installPin.pin.split("").join(" ")}`} className="inline-block select-all rounded-md border-2 border-primary bg-muted px-5 py-2 font-mono text-5xl font-bold tracking-[0.3em] text-primary">{installPin.pin}</p>
    </div>}
    <p className="flex items-center gap-2 text-xs"><Loader2 className="size-3 animate-spin" />Waiting for BM Player to accept the PIN — this page moves on by itself.</p>
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-xs">Just for you — lasts 24 hours.</p>
      <Button variant="outline" size="sm" disabled={busy} onClick={newPin}><KeyRound className="size-4" />Make a new PIN</Button>
    </div>
    <p className="text-xs">BM Player went straight on without asking? Updates and already-linked Devices do not need a PIN.</p>
    <Button variant="outline" size="sm" onClick={() => setStep(2)}>I'm updating — continue without a PIN</Button>
  </div>;
  const amazon = (href: string, name: string) => <div className="space-y-2 text-sm text-muted-foreground">
    <p>On your Fire TV, open the {strong("Amazon Appstore")}, search for {strong(name)}, then press {strong("Get")}.</p>
    <p className="text-xs">Can't find it? Open the Amazon listing as a backup, sign in with the same Amazon account as your Fire TV and choose it under {strong("Deliver to")}:</p>
    <Button asChild variant="outline" size="sm"><a href={href} target="_blank" rel="noopener noreferrer">Open {name} on Amazon</a></Button>
  </div>;

  const downloaderBody: Record<(typeof DOWNLOADER_PARTS)[number]["id"], ReactNode> = {
    manager: <p className="text-sm text-muted-foreground">On the Device, open the app store, search for {strong("Downloader")} (orange icon, by AFTVnews) and install it.</p>,
    access: <div className="space-y-3 text-sm text-muted-foreground">
      <p>Open {strong("Downloader")} on the Device. The first time, it asks to access photos, media and files — press {strong("Allow")}. Without this it cannot save BM Player.</p>
      <img src={downloaderAllowPrompt.url} alt="Downloader asking to access photos, media and files, with Allow highlighted" width={800} height={450} loading="lazy" className="w-full max-w-md rounded-md border border-border" />
      <p className="text-xs">Pressed Deny by mistake? Go to Settings › Applications › Manage Installed Applications › Downloader › Permissions and switch it on. Then press OK on Downloader's Quick Start Guide.</p>
    </div>,
    developer: <div className="space-y-2 text-sm text-muted-foreground">
      <p>{strong("Amazon Fire TV:")} Settings › My Fire TV › About, highlight your Device name and press OK {strong("7 times")} until it says you are a developer.</p>
      <p>{strong("Android / Google TV:")} Settings › System › About, scroll to {strong("Android TV OS build")} and press OK {strong("7 times")} until it says you are a developer.</p>
      <p>Already says “No need, you are already a developer”? It's on — carry on.</p>
    </div>,
    allow: <InstallUnknownAppsHelp source="Downloader" />,
    send: <div className="space-y-3 text-sm text-muted-foreground">
      <p>Open {strong("Downloader")}, select the address box, type this exactly, then press {strong("Go")}:</p>
      {link && <p className="select-all break-all rounded-md bg-muted px-3 py-2 font-mono text-2xl font-bold text-primary">{playerDownloaderAddress(link.token)}</p>}
      <p>The download starts by itself. Leave {strong("Downloader")} open until it finishes.</p>
      {codeNote}
      {downloadState}
    </div>,
    install: <p className="text-sm text-muted-foreground">When the download finishes, Downloader asks what to do. Press {strong("Install")}, then press {strong("Open")} when the Device offers it. A fresh install or reinstall asks for your website PIN next; an update does not.</p>,
    pin: pinBody,
  };
  const fileManagerBody: Record<(typeof FILE_MANAGER_PARTS)[number]["id"], ReactNode> = {
    manager: amazon(fmRoute.fileManagerUrl, "BM Support File Manager"),
    commander: <div className="space-y-4">
      <p className="text-sm text-muted-foreground">BM Support File Manager saves the file; one of these apps installs it. You only need one — if one is unavailable for your Device, use the other.</p>
      {amazon("https://www.amazon.co.uk/gp/mas/dl/android?p=com.ghisler.android.TotalCommander", "Total Commander")}
      {amazon("https://www.amazon.co.uk/gp/mas/dl/android?p=com.lonelycatgames.Xplore", "X-plore")}
      <p className="text-sm text-muted-foreground">If neither is available, go back and choose Downloader.</p>
    </div>,
    developer: <div className="space-y-2 text-sm text-muted-foreground">
      <p>On your {strong("Amazon Fire TV")}, open Settings › My Fire TV › About, highlight your Device name and press OK {strong("7 times")} until it says you are a developer.</p>
      <p>Go back to My Fire TV › Developer options. Already says “No need, you are already a developer”? It's on — carry on.</p>
    </div>,
    allow: <InstallUnknownAppsHelp source="Total Commander or X-plore" fileManager amazonOnly />,
    send: <div className="space-y-3 text-sm text-muted-foreground">
      <p>Open {strong("BM Support File Manager")} on the Device, choose {strong("BM Support download")} and type this code:</p>
      {link && <p className="select-all rounded-md bg-muted px-3 py-2 font-mono text-3xl font-bold tracking-widest text-primary">{link.token}</p>}
      <p>The file saves to {strong("My downloads")} in BM Support File Manager.</p>
      {codeNote}
      {downloadState}
    </div>,
    install: <p className="text-sm text-muted-foreground">In {strong("BM Support File Manager › My downloads")}, press {strong("Open with")} on the BM Player file, then {strong("Open Total Commander")} or {strong("Open X-plore")}. It opens at the right folder; if it starts somewhere else, go to {strong("Internal shared storage › Download › BM File Manager")}. Choose the {strong("BM Player")} file and press {strong("Install")}, then press {strong("Open")} when the Device offers it. A fresh install or reinstall asks for your website PIN next; an update does not.</p>,
    pin: pinBody,
  };
  const body = method === "filemanager"
    ? fileManagerBody[current.id as keyof typeof fileManagerBody]
    : downloaderBody[current.id as keyof typeof downloaderBody];

  return <div className="space-y-6">
    {linkedDevices.length > 0 && <section role="status" aria-label="Already linked Devices" className="space-y-3 rounded-lg border border-green-600/40 bg-green-600/10 p-5">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground"><Check className="size-5 text-green-600" />BM Player already installed and linked</h3>
      <ul className="space-y-1 text-sm text-foreground">{linkedDevices.map((device) => <li key={device.id}>{device.name?.trim() || (device.platform === "firetv" ? "Fire TV Device" : "Android Device")}</li>)}</ul>
      <p className="text-sm text-muted-foreground">{readyToWatch ? "You're ready to start watching. Open BM Player on the linked Device — there's no need to install or link it again." : "There's no need to install or link this Device again. Check your subscription before you start watching."}</p>
      <Button asChild size="sm" variant="outline"><Link to="/send-to-app"><Tv className="size-4" />View linked Devices</Link></Button>
      <p className="text-xs text-muted-foreground">Installing on another Device? Follow the steps below.</p>
    </section>}
    <p className="text-sm text-muted-foreground">BM Player{link?.version ? ` ${link.version}` : ""} downloads straight onto your Fire TV, Android box or Google TV. There is nothing to install on a phone or computer.</p>

    <ol className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {STEP_TITLES.map((t, i) => {
        const complete = i < step;
        const active = i === step;
        return <li key={t}><Button type="button" variant="ghost" disabled={busy || !reachable[i] || (i > step)} onClick={() => setStep(i)} className="h-auto gap-2 p-0">
          <span className={`flex size-7 items-center justify-center rounded-full border text-xs font-bold ${complete ? "border-green-600 bg-green-600 text-white" : active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted text-muted-foreground"}`}>
            {complete ? <Check className="size-4" /> : i + 1}
          </span>
          <span className={`text-sm ${active ? "font-semibold text-foreground" : complete ? "text-foreground" : "text-muted-foreground"}`}>{t}</span>
        </Button></li>;
      })}
    </ol>

    {step === 0 && <section className="space-y-3">
      <h3 className="text-lg font-semibold text-foreground">Step 1 · How do you want to install BM Player?</h3>
      <p className="text-sm text-muted-foreground">Both ways put BM Player on the Device. Pick one and we'll take you through it one part at a time.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {([
          { key: "downloader", icon: Download, title: "Downloader app", note: "Fire TV, Android box or Google TV. Type a short address into Downloader." },
          ...(showFm ? [{ key: "filemanager", icon: FolderOpen, title: "BM Support File Manager — Amazon only", note: "Amazon Fire TV only. Enter a code in our app from the Amazon Appstore." }] as const : []),
        ] as const).map(({ key, icon: Icon, title, note }) => (
          <Button key={key} type="button" variant="outline" disabled={busy} onClick={() => choose(key)}
            className={`h-auto flex-col items-start gap-2 whitespace-normal p-5 text-left ${method === key ? "border-primary bg-primary/10" : ""}`}>
            {busy ? <Loader2 className="size-8 animate-spin text-primary" /> : <Icon className="size-8 text-primary" />}
            <span className="text-base font-semibold text-foreground">{title}</span>
            <span className="text-xs text-muted-foreground">{note}</span>
          </Button>
        ))}
      </div>
      {showFm && <p className="text-xs text-muted-foreground">Using Android / Google TV? Choose Downloader. BM Support File Manager is currently for Amazon Fire TV only.</p>}
    </section>}

    {step === 1 && method && <section className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground">Step 2 · Install BM Player with {method === "filemanager" ? "BM Support File Manager" : "Downloader"}</h3>
      <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${parts.length}, minmax(0, 1fr))` }} aria-label="Install parts">
        {parts.map((item, k) => <li key={item.id} className="flex min-w-0 flex-col items-center gap-2 text-center">
          <div className="flex w-full items-center">
            <span className={`h-0.5 flex-1 ${k === 0 ? "opacity-0" : k <= part ? "bg-primary" : "bg-border"}`} />
            <span className={`flex size-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${k < part ? "border-primary bg-primary text-primary-foreground" : k === part ? "border-primary bg-background text-primary ring-4 ring-primary/20" : "border-border bg-background text-muted-foreground"}`}>{k < part ? <Check className="size-4" /> : k + 1}</span>
            <span className={`h-0.5 flex-1 ${k === parts.length - 1 ? "opacity-0" : k < part ? "bg-primary" : "bg-border"}`} />
          </div>
          <span className={`text-xs leading-tight ${k === part ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{item.label}</span>
        </li>)}
      </ol>
      <div className="rounded-xl border border-border bg-card/90 p-5 shadow-lg backdrop-blur sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Part {part + 1} of {parts.length}</p>
        <p className="mb-3 text-lg font-semibold text-foreground">{current.label}</p>
        {body}
        {current.id === "install" && <div className="mt-4 space-y-2 text-xs text-muted-foreground">
          {finished && <p className="flex items-center gap-2"><Check className="size-3 text-green-600" />BM Player download detected.</p>}
          <p className="flex items-center gap-2"><Loader2 className="size-3 animate-spin" />Waiting for BM Player to open on the Device — this page moves on by itself.</p>
          <p>Nothing happening after you opened BM Player? Press “I've opened BM Player — next” below. Updates can continue without a PIN on the next part.</p>
        </div>}
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button variant="ghost" size="sm" onClick={() => (part === 0 ? setStep(0) : setPart(part - 1))}><ArrowLeft className="size-4" />Back</Button>
        <Button size="sm" disabled={playerPartLocked(current.id, seen, pinAccepted)} onClick={() => (part === parts.length - 1 ? setStep(2) : setPart(part + 1))}>{current.next}<ArrowRight className="size-4" /></Button>
      </div>
    </section>}

    {step === 2 && <section role="status" aria-label="Installation confirmed" className="space-y-3 rounded-lg border border-green-600/40 bg-green-600/10 p-5 text-center">
      <PartyPopper className="mx-auto size-10 text-green-600" />
      <h3 className="text-lg font-semibold text-foreground">BM Player installed</h3>
      <p className="text-sm text-muted-foreground">{pinAccepted ? "BM Player accepted your website PIN and is now showing a device code — use the button below to link your Device." : "BM Player is on your Device. Open it to see your device code, then use the button below to link your Device."}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild size="sm"><Link to="/send-to-app"><Tv className="size-4" />Go to Link Device</Link></Button>
        <Button variant="outline" size="sm" onClick={() => setStep(1)}><ArrowLeft className="size-4" />Back to the steps</Button>
        <Button variant="ghost" size="sm" onClick={reset}>Start again</Button>
      </div>
    </section>}
  </div>;
}
