import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, Copy, KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InstallUnknownAppsHelp, unknownAppsHelp } from "./InstallUnknownAppsHelp";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { issuedCodeVisible, installerStages } from "@/lib/admin-installer-progress";
import { issueAdminEnablerCode, listAdminEnablerIssues, type AdminEnablerIssueRow } from "@/lib/admin-enabler-issue.functions";

const DEVICE_LABEL = { amazon: "Amazon Fire TV", android: "Android / Google TV" } as const;
const PURPOSE_LABEL = { install: "Install apps", support: "Screen sharing" } as const;
const DOWNLOAD_CHOICES = { player: "BM Player · direct download", enabler: "Screen sharing · BM Support Installer" } as const;
const INSTALLER_LABEL = { player: "BM Player · direct download", direct: "BM Direct Install · on the Device", enabler: "BM Support Installer · Phone / Mac" } as const;
const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Choice<T extends string>({ value, options, onChange }: { value: T | null; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {(Object.keys(options) as T[]).map((k) => (
        <Button key={k} type="button" size="sm" className={value === k ? "" : "border-foreground/30 bg-background text-foreground hover:border-primary"} variant={value === k ? "default" : "outline"} onClick={() => onChange(k)}>{options[k]}</Button>
      ))}
    </div>
  );
}

function status(r: AdminEnablerIssueRow) {
  if (r.installer === "player") {
    if (r.completedAt) return "Downloaded — installation not confirmed";
    if (Date.parse(r.expiresAt) <= Date.now()) return "Expired";
    return r.usedAt ? "Downloading BM Player" : "Waiting for download";
  }
  if (r.completedAt) return "Apps installed";
  if (r.usedAt) return "Code used";
  if (Date.parse(r.expiresAt) <= Date.now()) return "Expired";
  return r.pinLoggedIn ? "Signed in, code not used yet" : "Not used yet";
}

/** Live status bar: ticks off each step as the customer's installer reports it. */
function ProgressBar({ row }: { row: AdminEnablerIssueRow }) {
  const list = installerStages(row);
  const doneCount = list.filter((s) => s.done).length;
  const pct = Math.round((doneCount / list.length) * 100);
  return (
    <div className="min-w-52 space-y-1.5">
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
      <ol className="space-y-0.5">
        {list.map((s) => (
          <li key={s.label} className={`flex items-center gap-1.5 text-xs ${s.done ? "font-medium text-foreground" : "text-muted-foreground"}`}>
            <span className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border ${s.done ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"}`}>
              {s.done && <Check className="h-2.5 w-2.5" />}
            </span>
            {s.label}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Admin/management issue a website code + Enabler PIN for someone without a website account, logged separately. */
export function AdminEnablerCodes() {
  const issueFn = useServerFn(issueAdminEnablerCode);
  const listFn = useServerFn(listAdminEnablerIssues);
  const [name, setName] = useState("");
  const [device, setDevice] = useState<"amazon" | "android" | null>(null);
  const [installer, setInstaller] = useState<"player" | "enabler">("player");
  const [purpose, setPurpose] = useState<"install" | "support">("install");
  const [apps, setApps] = useState<{ name: string; path: string }[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("issue");
  const [now, setNow] = useState(Date.now());
  const [appsLoading, setAppsLoading] = useState(true);
  const [log, setLog] = useState<AdminEnablerIssueRow[] | null>(null);

  useEffect(() => {
    fetch("/api/public/tv-install-list").then((r) => r.json()).then((d: { apps?: { name: string; path: string }[] }) => {
      const list = d.apps ?? []; setApps(list);
      // BM Player is always ticked first by default.
      setPicked(new Set(list.filter((a) => a.name === "BM Player").map((a) => a.path)));
    }).catch(() => { setApps([]); toast.error("Couldn't load the apps. Refresh and try again."); }).finally(() => setAppsLoading(false));
  }, []);
  const loadLog = useCallback(async () => {
    try { setLog(await listFn()); } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't load the log.");  }
  }, [listFn]);
  useEffect(() => {
    void loadLog();
    const t = setInterval(() => { setNow(Date.now()); void loadLog(); }, 5000);
    return () => clearInterval(t);
  }, [loadLog]);

  const issue = async () => {
    if (!name.trim()) return toast.error("Type the person's name.");
    if (!device) return toast.error("Select the device type.");
    if (installer !== "player" && purpose === "install" && !picked.size) return toast.error("Tick at least one app to install.");
    setBusy(true);
    try {
      await issueFn({ data: { name: name.trim(), device, installer, purpose, appPaths: installer !== "player" && purpose === "install" ? [...picked] : [] } });
      setName(""); setTab("issued"); await loadLog();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't issue a code."); }
    finally { setBusy(false); }
  };
  const copy = (v: string) => { void navigator.clipboard.writeText(v); toast.success("Copied"); };

  return (
    <Tabs value={tab} onValueChange={setTab} className="w-full min-w-0">
      <TabsList className="h-auto min-h-10 flex-wrap"><TabsTrigger value="issue" className="px-5">Issue a code</TabsTrigger><TabsTrigger value="issued" className="px-5">Issued codes</TabsTrigger><TabsTrigger value="log" className="px-5">Log</TabsTrigger></TabsList>
      <TabsContent value="issue">
        <section className="space-y-6 rounded-lg border-2 border-primary/70 bg-card p-5 text-card-foreground sm:p-7">
          <div>
            <h2 className="font-display text-xl font-semibold">{installer === "player" ? "BM Player customer download" : "Screen sharing PIN & website code"}</h2>
            {installer === "player" && <p className="mt-2 text-sm text-muted-foreground">Create a personal 24-hour BM Player download for someone without a website account. No installer app or PIN is needed.</p>}
          </div>
          <label className="block space-y-2"><span className="text-sm font-medium">Reference name (required)</span>
            <Input className="h-11 border-foreground/30 bg-background" required value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="Who is this for?" /></label>
          <div className="grid gap-6 border-y border-border/70 py-6 sm:grid-cols-2">
          <div className="space-y-1.5"><span className="text-sm font-medium">What is it for?</span><Choice value={installer} options={DOWNLOAD_CHOICES} onChange={(v) => { setInstaller(v); setPurpose(v === "player" ? "install" : "support"); }} /></div>
          <div className="space-y-1.5"><span className="text-sm font-medium">Device (required)</span><Choice value={device} options={DEVICE_LABEL} onChange={setDevice} /></div>
          </div>
          {installer !== "player" && purpose === "install" && (
            <div className="space-y-1.5"><span className="text-sm font-medium">Apps to install (required)</span>
              {appsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : !apps.length ? <p className="text-sm text-muted-foreground">No apps available.</p> : null}
              <div className="grid gap-2 sm:grid-cols-2">
                {apps.map((a) => (
                  <label key={a.path} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-4 py-3 text-sm transition-colors ${picked.has(a.path) ? "border-primary bg-primary/15" : "border-foreground/30 bg-background hover:border-primary/60"}`}>
                    <input className="size-4 shrink-0 accent-primary" type="checkbox" checked={picked.has(a.path)} onChange={(e) => setPicked((s) => { const n = new Set(s); if (e.target.checked) n.add(a.path); else n.delete(a.path); return n; })} />
                    {a.name}
                  </label>
                ))}
              </div>
            </div>
          )}
          {purpose === "support" && <p className="text-sm text-muted-foreground">BM Support Installer puts BM Remote Helper on the Device and shows a Device code. Use that code in TV Remote to connect.</p>}
          <Button className="h-auto min-h-11 w-full whitespace-normal py-3 sm:w-auto" onClick={() => void issue()} disabled={busy || !name.trim() || !device || (installer !== "player" && purpose === "install" && (appsLoading || !picked.size))}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} {installer === "player" ? "Create BM Player download link" : "Generate PIN & website code"}</Button>

        </section>
      </TabsContent>
      <TabsContent value="issued">
        <section className="space-y-4 py-3">
          {log === null ? <Loader2 className="m-4 h-5 w-5 animate-spin" /> : log.filter(r => issuedCodeVisible(r, now)).length === 0 ? <p className="py-6 text-sm text-muted-foreground">No issued codes in the last 24 hours.</p> : log.filter(r => issuedCodeVisible(r, now)).map(row => {
            const display = row.display;
            if (row.installer === "player") return <PlayerDownloadCard key={row.id} row={row} copy={copy} />;
            if (!display) return <div key={row.id} className="rounded-lg border bg-card p-5 space-y-4"><h3 className="font-semibold">{row.name}</h3><p className="text-sm text-muted-foreground">This older code was shown only when issued.</p><ProgressBar row={row} /></div>;
            return <div key={row.id}>
            <div className="space-y-4 rounded-lg border border-primary/40 bg-background/90 p-5">
              <p className="text-sm">For <b>{row.name}</b> · {INSTALLER_LABEL[row.installer]}</p>
              <p className="text-sm text-muted-foreground">{row.installer === "direct" ? 'App login PIN stays valid until the customer presses “All done”.' : `App login PIN expires ${fmt(display.pinExpiresAt)} (24 hours).`} Website code expires {fmt(row.expiresAt)} (24 hours).</p>
              {([["App PIN", display.pin], ["Website code", display.code]] as const).map(([label, v]) => (
                <div key={label} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted-foreground">{label}</span>
                  <span className="flex items-center gap-2 font-mono text-2xl font-bold tracking-widest">{v.slice(0, 3)} {v.slice(3)}
                    <Button size="icon" variant="ghost" onClick={() => copy(v)} aria-label={`Copy ${label}`}><Copy className="h-4 w-4" /></Button></span>
                </div>
              ))}
              {display.downloaderUrl && (
                <div className="space-y-1 border-t pt-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-muted-foreground">Downloader link</span>
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="break-all font-mono font-semibold">{display.downloaderUrl.replace(/^https:\/\//, "")}</span>
                      <Button size="icon" variant="ghost" className="shrink-0" onClick={() => copy(display.downloaderUrl ?? "")} aria-label="Copy Downloader link"><Copy className="h-4 w-4" /></Button>
                    </div>
                  </div>
                  {display.downloaderExpiresAt && <p className="text-xs text-muted-foreground">Expires {fmt(display.downloaderExpiresAt)} or when installation completes.</p>}
                </div>
              )}
              <div className="border-t pt-4 space-y-3" aria-live="polite">
                <div className="flex justify-between gap-3"><h3 className="text-sm font-semibold">Installation stages</h3><span className="text-xs text-muted-foreground">{status(row)}</span></div>
                <ProgressBar row={row} />
              </div>
            </div>
            </div>;
          })}
        </section>
      </TabsContent>
      <TabsContent value="log">
        <section className="py-2">
          {log === null ? <Loader2 className="m-4 h-5 w-5 animate-spin" /> : log.length === 0 ? <p className="p-4 text-sm text-muted-foreground">No codes issued yet.</p> : (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead className="text-left text-muted-foreground"><tr><th className="p-2">Name</th><th className="p-2">Device</th><th className="p-2">For</th><th className="p-2">Issued</th><th className="p-2">By</th><th className="p-2">Status</th></tr></thead>
              <tbody>{log.map((r) => (
                <tr key={r.id} className="border-t align-top">
                  <td className="p-2 font-medium">{r.name}</td><td className="p-2">{DEVICE_LABEL[r.device]}<div className="text-xs text-muted-foreground">{INSTALLER_LABEL[r.installer]}</div></td><td className="p-2">{PURPOSE_LABEL[r.purpose]}<div className="text-xs text-muted-foreground">{r.apps.map((path) => apps.find((a) => a.path === path)?.name ?? "App no longer listed").join(", ")}</div></td>
                  <td className="p-2 whitespace-nowrap">{fmt(r.createdAt)}</td><td className="p-2">{r.issuedBy ?? "—"}</td>
                  <td className="p-2"><ProgressBar row={r} /><div className="mt-1 text-xs text-muted-foreground">{status(r)}{r.completedApps.length > 0 && ` · ${r.completedApps.join(", ")}`}</div></td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </section>
      </TabsContent>
    </Tabs>
  );
}


function PlayerDownloadCard({ row, copy }: { row: AdminEnablerIssueRow; copy: (value: string) => void }) {
  const url = row.display?.downloaderUrl;
  const amazon = row.device === "amazon";
  const helpSource = amazon ? "Downloader or your chosen Total Commander / X-plore app" : "Downloader";
  const instructions = `Install BM Player on your Device:
1. ${amazon ? "Use Downloader, or search the Amazon Appstore for BM Support File Manager and install Total Commander or X-plore." : "Use Downloader on your Android / Google TV Device."}
2. Turn on developer options, then check installation permission for ${amazon ? "Downloader or your chosen file manager" : "Downloader"}.
${unknownAppsHelp(helpSource, amazon).map(item => `${item.title}: ${item.text}`).join("\n")}
3. In Downloader, press Allow when it asks for file access, then enter this link: ${url ?? ""}
${amazon ? `   In BM Support File Manager, open BM Support download and enter this code: ${row.display?.code ?? ""}.\n` : ""}4. Download BM Player, press Install, then Open and send staff the Device code.
This download expires ${fmt(row.expiresAt)}. No Installer PIN or website code is needed.`;
  return <section className="space-y-4 rounded-lg border border-primary/40 bg-background/90 p-5">
    <h3 className="font-semibold">BM Player download · {row.name}</h3>
    <p className="text-sm text-muted-foreground">{DEVICE_LABEL[row.device]} · Expires {fmt(row.expiresAt)} (24 hours). This installs BM Player itself, not BM Direct Install.</p>
    {url ? <>
      <div className="flex items-center justify-between gap-3 border-y py-3"><span className="min-w-0 break-all font-mono text-sm">{url}</span><Button size="icon" variant="ghost" className="shrink-0" onClick={() => copy(url)} aria-label="Copy BM Player download link"><Copy className="h-4 w-4" /></Button></div>
      {amazon && <div className="flex items-center justify-between gap-3"><span className="min-w-0 break-all text-sm">BM Support File Manager code (Amazon Fire TV only): <b className="font-mono">{row.display?.code}</b></span><Button size="icon" variant="ghost" className="shrink-0" onClick={() => copy(row.display?.code ?? "")} aria-label="Copy BM Player download code"><Copy className="h-4 w-4" /></Button></div>}
      <ol className="list-decimal space-y-2 pl-5 text-sm">
        <li>{amazon ? "Use Downloader, or BM Support File Manager with Total Commander or X-plore." : "Use Downloader on your Android / Google TV Device."}</li>
        <li>Turn on developer options, then check installation permission.<div className="mt-2"><InstallUnknownAppsHelp source={helpSource} fileManager={amazon} amazonOnly={amazon} /></div></li>
        <li>In Downloader, press <b>Allow</b> for file access and enter the download link.{amazon && <> In BM Support File Manager, open <b>BM Support download</b> and enter the code above.</>}</li>
        <li>Download BM Player, press <b>Install</b>, then <b>Open</b>.</li>
      </ol>
      <Button variant="outline" onClick={() => copy(instructions)}><Copy className="h-4 w-4" />Copy customer instructions</Button>
    </> : <p className="text-sm text-muted-foreground">This download code is no longer available.</p>}
    <div className="space-y-3 border-t pt-4" aria-live="polite"><p className="text-sm font-medium">{status(row)}</p><ProgressBar row={row} /><p className="text-xs text-muted-foreground">Download progress updates automatically. A download does not confirm installation or link a Device. After opening BM Player, send staff the Device code so they can link it.</p></div>
  </section>;
}
