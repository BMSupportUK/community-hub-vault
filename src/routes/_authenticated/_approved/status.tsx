import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  Plus,
  Paperclip,
  FileText,
  Info,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import statusBg from "@/assets/status-bg.jpg";
import { PushNotificationsToggle } from "@/components/app/PushNotificationsToggle";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  createIncidentWithPush,
  postIncidentUpdateWithPush,
  updateIncidentWithPush,
} from "@/lib/push.functions";
import { MaintenanceList, useUpcomingMaintenance } from "@/components/app/StatusMaintenance";
import { formatMaintenanceTime } from "@/lib/status-maintenance";

export const Route = createFileRoute("/_authenticated/_approved/status")({
  component: StatusPage,
  head: () => ({
    meta: [
      { title: "System Status · BM Support" },
      { name: "description", content: "Check current and resolved BM Support service incidents and manage outage alerts." },
      { property: "og:title", content: "System Status · BM Support" },
      { property: "og:description", content: "Check current and resolved BM Support service incidents and manage outage alerts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type IncidentStatus = "investigating" | "identified" | "monitoring" | "completed";

interface Attachment {
  name: string;
  url: string;
  size: number;
  type: string;
}

interface Incident {
  id: string;
  title: string;
  description: string | null;
  status: IncidentStatus;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  attachments: Attachment[];
}

interface IncidentUpdate {
  id: string;
  incident_id: string;
  status: IncidentStatus;
  message: string;
  created_at: string;
  attachments: Attachment[];
}

const STATUS_META: Record<IncidentStatus, { label: string; classes: string; icon: React.ComponentType<{ className?: string }> }> = {
  investigating: { label: "Investigating", classes: "bg-violet-500/15 text-violet-300 border-violet-500/30", icon: Search },
  identified: { label: "Identified", classes: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30", icon: AlertTriangle },
  monitoring: { label: "Monitoring", classes: "bg-blue-500/15 text-blue-300 border-blue-500/30", icon: Eye },
  completed: { label: "Completed", classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30", icon: CheckCircle2 },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function incidentArchiveDate(incident: Incident): Date {
  const resolved = incident.resolved_at ? new Date(incident.resolved_at) : null;
  if (resolved && !Number.isNaN(resolved.getTime())) return resolved;
  return new Date(incident.updated_at);
}

async function uploadFiles(files: File[]): Promise<Attachment[]> {
  const out: Attachment[] = [];
  for (const f of files) {
    if (f.size > 25 * 1024 * 1024) {
      toast.error(`${f.name} is over 25MB`);
      continue;
    }
    const safe = f.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe}`;
    const { error } = await supabase.storage.from("status-attachments").upload(path, f, {
      cacheControl: "3600",
      upsert: false,
      contentType: f.type || undefined,
    });
    if (error) {
      toast.error(`Upload failed: ${error.message}`);
      continue;
    }
    const { data } = supabase.storage.from("status-attachments").getPublicUrl(path);
    out.push({ name: f.name, url: data.publicUrl, size: f.size, type: f.type });
  }
  return out;
}

function AttachmentList({ items }: { items: Attachment[] }) {
  if (!items?.length) return null;
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {items.map((a, i) => {
        const isImg = a.type?.startsWith("image/");
        return isImg ? (
          <a key={i} href={a.url} target="_blank" rel="noreferrer" className="block">
            <img
              src={a.url}
              alt={a.name}
              className="size-20 rounded-lg object-cover border border-border hover:opacity-80"
            />
          </a>
        ) : (
          <a
            key={i}
            href={a.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-border bg-surface-2 text-xs hover:border-primary"
          >
            <FileText className="size-3.5" />
            <span className="max-w-[180px] truncate">{a.name}</span>
          </a>
        );
      })}
    </div>
  );
}

function FilePicker({
  files,
  setFiles,
  disabled,
}: {
  files: File[];
  setFiles: (f: File[]) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-border bg-surface-2 text-xs cursor-pointer hover:border-primary">
        <Paperclip className="size-3.5" />
        <span>Attach files</span>
        <input
          type="file"
          multiple
          className="hidden"
          disabled={disabled}
          onChange={(e) => {
            const list = Array.from(e.target.files ?? []);
            setFiles([...files, ...list]);
            e.target.value = "";
          }}
        />
      </label>
      {files.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {files.map((f, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-border bg-surface-2 text-[11px]"
            >
              <span className="max-w-[160px] truncate">{f.name}</span>
              <button
                type="button"
                onClick={() => setFiles(files.filter((_, j) => j !== i))}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusPage() {
  const { hasAny } = useAuth();
  const canManage = hasAny(["admin", "management", "staff"]);
  const [incidents, setIncidents] = useState<Incident[] | null>(null);
  const [tab, setTab] = useState<"active" | "completed" | "maintenance">("active");
  const [archiveYear, setArchiveYear] = useState<number | null>(null);
  const [archiveMonth, setArchiveMonth] = useState<number | null>(null);
  const [editor, setEditor] = useState<{ open: boolean; incident?: Incident }>({ open: false });

  const maintenance = useUpcomingMaintenance();
  const upcoming = maintenance.items ?? [];

  const load = async () => {
    void maintenance.reload();
    const { data } = await supabase
      .from("status_incidents")
      .select("id, title, description, status, created_at, updated_at, resolved_at, attachments")
      .order("created_at", { ascending: false });
    setIncidents((data as Incident[] | null) ?? []);
  };

  useEffect(() => {
    load();
    const ch = supabase
      .channel("status-incidents")
      .on("postgres_changes", { event: "*", schema: "public", table: "status_incidents" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "status_incident_updates" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  const active = (incidents ?? []).filter((i) => i.status !== "completed");
  const completed = (incidents ?? []).filter((i) => i.status === "completed");
  const archiveYears = Array.from(new Set(completed.map((incident) => incidentArchiveDate(incident).getFullYear())))
    .sort((a, b) => b - a);
  const selectedYear = archiveYear !== null && archiveYears.includes(archiveYear) ? archiveYear : (archiveYears[0] ?? null);
  const monthsWithIncidents = selectedYear === null
    ? []
    : Array.from(new Set(
        completed
          .filter((incident) => incidentArchiveDate(incident).getFullYear() === selectedYear)
          .map((incident) => incidentArchiveDate(incident).getMonth()),
      )).sort((a, b) => b - a);
  const selectedMonth = archiveMonth !== null && monthsWithIncidents.includes(archiveMonth)
    ? archiveMonth
    : (monthsWithIncidents[0] ?? null);
  const monthCounts = MONTHS.map((_, monthIndex) =>
    selectedYear === null
      ? 0
      : completed.filter((incident) => {
          const date = incidentArchiveDate(incident);
          return date.getFullYear() === selectedYear && date.getMonth() === monthIndex;
        }).length,
  );
  const list = tab === "active"
    ? active
    : completed.filter((incident) => {
        const date = incidentArchiveDate(incident);
        return date.getFullYear() === selectedYear && date.getMonth() === selectedMonth;
      });

  return (
    <main
      className="relative min-h-0 min-w-0 flex-1 overflow-y-auto bg-[#1a0b2e] bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ backgroundImage: `url(${statusBg})` }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-[#1a0b2e]/85 via-[#1a0b2e]/75 to-[#1a0b2e]/85 pointer-events-none" aria-hidden />
      <div className="relative z-10 grid min-h-full w-full min-w-0 grid-cols-1 items-start gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-0 lg:px-0 lg:py-0 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6 lg:px-8 lg:py-8 2xl:px-10">
        <header className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-gradient-primary grid place-items-center shadow-glow">
              <Activity className="size-5 text-white" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">Incidents</h1>
              <p className="text-sm text-muted-foreground">Track active and resolved issues across our services.</p>
            </div>
          </div>
          {canManage && (
            <button
              onClick={() => setEditor({ open: true })}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-accent text-white font-medium shadow-glow hover:opacity-90"
            >
              <Plus className="size-4" /> Add Issue
            </button>
          )}
        </header>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-border">
          {(["active", "completed", "maintenance"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm font-medium -mb-px border-b-2 transition-colors ${
                tab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t === "active" ? "Active Issues" : t === "completed" ? "Completed" : "Upcoming maintenance"} ({t === "active" ? active.length : t === "completed" ? completed.length : upcoming.length})
            </button>
          ))}
        </div>

        {tab === "completed" && completed.length > 0 && (
          <div className="space-y-3" aria-label="Completed incident archive period">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Years">
              {archiveYears.map((year) => (
                <button
                  key={year}
                  type="button"
                  role="tab"
                  aria-selected={selectedYear === year}
                  onClick={() => {
                    const latestMonth = completed
                      .filter((incident) => incidentArchiveDate(incident).getFullYear() === year)
                      .reduce((latest, incident) => Math.max(latest, incidentArchiveDate(incident).getMonth()), 0);
                    setArchiveYear(year);
                    setArchiveMonth(latestMonth);
                  }}
                  className={`min-w-20 rounded-md border px-3 py-1.5 text-sm font-semibold transition-colors ${
                    selectedYear === year
                      ? "border-primary bg-primary/20 text-primary"
                      : "border-border bg-surface-1/50 text-muted-foreground hover:border-primary/60 hover:text-foreground"
                  }`}
                >
                  {year}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label={`Months in ${selectedYear ?? "archive"}`}>
              {MONTHS.map((month, monthIndex) => (
                <button
                  key={month}
                  type="button"
                  role="tab"
                  aria-selected={selectedMonth === monthIndex}
                  onClick={() => setArchiveMonth(monthIndex)}
                  className={`flex min-w-14 shrink-0 items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    selectedMonth === monthIndex
                      ? "border-fuchsia-400/70 bg-fuchsia-500/25 text-foreground"
                      : "border-border bg-surface-1/50 text-muted-foreground hover:border-fuchsia-400/50 hover:text-foreground"
                  }`}
                >
                  <span>{month}</span>
                  {monthCounts[monthIndex] > 0 && (
                    <span className="grid min-w-5 place-items-center rounded-full bg-fuchsia-500/30 px-1 text-[10px] text-fuchsia-100">
                      {monthCounts[monthIndex]}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* List */}
        {tab === "maintenance" ? (
          <MaintenanceList items={maintenance.items} canManage={canManage} reload={maintenance.reload} />
        ) : incidents === null ? (
          <div className="grid place-items-center py-16 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        ) : list.length === 0 ? (
          <div className="text-center text-sm text-muted-foreground py-12">
            {tab === "active"
              ? "No active incidents."
              : completed.length === 0
                ? "No completed incidents yet."
                : `No completed incidents in ${selectedMonth === null ? "this month" : MONTHS[selectedMonth]} ${selectedYear ?? ""}.`}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4 items-start">
            {list.map((i) => (
              <IncidentCard
                key={i.id}
                incident={i}
                canManage={canManage}
                onEdit={() => setEditor({ open: true, incident: i })}
              />
            ))}
          </div>
        )}
        </div>

        <aside aria-label="Outage notifications" className="min-w-0 border-t border-border/60 pt-6 lg:sticky lg:top-0 lg:min-h-0 lg:self-stretch lg:border-l lg:border-t-0 lg:bg-surface-1/30 lg:px-6 lg:py-8">
          <div className="space-y-4">
            {/* Status banner */}
            <div
              className={`rounded-2xl border p-4 flex items-start gap-3 ${
                active.length === 0
                  ? "border-success/40 bg-gradient-to-br from-success/10 via-primary/5 to-accent/10"
                  : "border-primary/40 bg-gradient-to-br from-primary/15 via-fuchsia-500/10 to-accent/15"
              }`}
            >
              {active.length === 0 ? (
                <CheckCircle2 className="size-7 text-success shrink-0" />
              ) : (
                <ShieldAlert className="size-7 text-primary shrink-0" />
              )}
              <div>
                <div className="font-display font-bold">
                  {active.length === 0
                    ? "All Services are Operational"
                    : `${active.length} active issue${active.length === 1 ? "" : "s"}`}
                </div>
                <div className="text-xs text-muted-foreground">
                  {active.length === 0
                    ? "No active incidents reported."
                    : "Our team is working to resolve the issues below."}
                </div>
              </div>
            </div>

            {upcoming.length > 0 && (
              <button
                type="button"
                onClick={() => setTab("maintenance")}
                className="w-full rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-left hover:border-amber-300"
              >
                <div className="text-xs font-semibold uppercase tracking-wide text-amber-200">Upcoming maintenance</div>
                <div className="mt-1 font-display font-semibold">{upcoming[0].title}</div>
                <div className="text-xs text-muted-foreground">{formatMaintenanceTime(upcoming[0].starts_at)} UK time</div>
              </button>
            )}

            <h2 className="font-display text-base font-semibold">Get notified about outages</h2>
            <p className="text-sm text-muted-foreground">Push alerts when an outage is created or updated. Works on Android Chrome (add to home screen for app-like alerts).</p>
            <PushNotificationsToggle />
          </div>
        </aside>
      </div>

      {editor.open && (
        <IncidentEditor
          incident={editor.incident}
          onClose={() => setEditor({ open: false })}
          onSaved={load}
        />
      )}
    </main>
  );
}

function IncidentCard({ incident, canManage, onEdit }: { incident: Incident; canManage: boolean; onEdit: () => void }) {
  const [open, setOpen] = useState(false);
  const [updates, setUpdates] = useState<IncidentUpdate[] | null>(null);
  const [posting, setPosting] = useState(false);
  const [msg, setMsg] = useState("");
  const [status, setStatus] = useState<IncidentStatus>(incident.status);
  const postUpdate = useServerFn(postIncidentUpdateWithPush);
  const [updateFiles, setUpdateFiles] = useState<File[]>([]);
  const { user } = useAuth();

  const meta = STATUS_META[incident.status];
  const Icon = meta.icon;

  const loadUpdates = async () => {
    const { data } = await supabase
      .from("status_incident_updates")
      .select("id, incident_id, status, message, created_at, attachments")
      .eq("incident_id", incident.id)
      .order("created_at", { ascending: false });
    setUpdates((data as IncidentUpdate[] | null) ?? []);
  };

  useEffect(() => {
    if (open && updates === null) loadUpdates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const post = async () => {
    if (!user || (!msg.trim() && updateFiles.length === 0)) return;
    setPosting(true);
    try {
      const uploaded = updateFiles.length ? await uploadFiles(updateFiles) : [];
      await postUpdate({
        data: {
          incidentId: incident.id,
          title: incident.title,
          status,
          message: msg.trim().slice(0, 500),
          attachments: uploaded,
          currentResolvedAt: incident.resolved_at,
        },
      });
      setMsg("");
      setUpdateFiles([]);
      await loadUpdates();
      toast.success("Update posted");
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    } finally {
      setPosting(false);
    }
  };

  const remove = async () => {
    if (!confirm("Delete this incident?")) return;
    const { error } = await supabase.from("status_incidents").delete().eq("id", incident.id);
    if (error) toast.error(error.message);
  };

  return (
    <>
    <div className={`rounded-2xl border border-purple-500/30 bg-purple-950/60 backdrop-blur-md overflow-hidden shadow-[0_8px_30px_-12px_rgba(168,85,247,0.5)] hover:border-fuchsia-500/60 hover:shadow-[0_10px_40px_-12px_rgba(217,70,239,0.55)] transition-all flex flex-col`}>
      <button onClick={() => setOpen(true)} className="w-full p-4 flex items-start gap-3 text-left hover:bg-purple-900/40 transition-colors">
        <div className={`size-11 rounded-xl border grid place-items-center shrink-0 ${meta.classes}`}>
          <Icon className="size-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <span className="font-display font-semibold text-purple-50 leading-snug line-clamp-2">{incident.title}</span>
          </div>
          <span className={`mt-1.5 inline-flex text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border ${meta.classes}`}>{meta.label}</span>
          <div className="text-[11px] text-purple-200/70 mt-2">
            Opened {new Date(incident.created_at).toLocaleString("en-GB")}
            {incident.resolved_at && (
              <span className="block">Resolved {new Date(incident.resolved_at).toLocaleString("en-GB")}</span>
            )}
          </div>
          <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-100 hover:bg-fuchsia-500/30 transition-colors">
            <Info className="size-3.5" /> More info
          </span>
        </div>
      </button>
    </div>

    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl w-[95vw] max-h-[90vh] overflow-y-auto bg-purple-950/95 border-purple-500/40 backdrop-blur-xl">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className={`size-11 rounded-xl border grid place-items-center shrink-0 ${meta.classes}`}>
              <Icon className="size-5" />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="font-display text-lg leading-snug text-left">{incident.title}</DialogTitle>
              <span className={`mt-1.5 inline-flex text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border ${meta.classes}`}>{meta.label}</span>
              <div className="text-[11px] text-purple-200/70 mt-1.5">
                Opened {new Date(incident.created_at).toLocaleString("en-GB")}
                {incident.resolved_at && (
                  <span className="block">Resolved {new Date(incident.resolved_at).toLocaleString("en-GB")}</span>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        <Tabs defaultValue="details" className="mt-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="updates">
              Updates{updates && updates.length > 0 ? ` (${updates.length})` : ""}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-4 mt-4">
            {incident.description ? (
              <p className="text-sm text-foreground/90 whitespace-pre-wrap">{incident.description}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">No description provided.</p>
            )}
            <AttachmentList items={incident.attachments ?? []} />
            {canManage && (
              <div className="flex justify-between pt-3 border-t border-border">
                <button onClick={onEdit} className="text-xs text-muted-foreground hover:text-foreground">
                  Edit issue details
                </button>
                <button onClick={remove} className="text-xs px-3 py-1.5 rounded-lg border border-border text-muted-foreground hover:text-destructive hover:border-destructive flex items-center gap-1">
                  <Trash2 className="size-3" /> Delete
                </button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="updates" className="space-y-4 mt-4">
            {updates === null ? (
              <div className="text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin inline" /></div>
            ) : updates.length === 0 ? (
              <div className="text-sm text-muted-foreground">No updates yet.</div>
            ) : (
              <ol className="space-y-3 border-l border-border pl-4">
                {updates.map((u) => {
                  const um = STATUS_META[u.status];
                  return (
                    <li key={u.id} className="relative">
                      <span className={`absolute -left-[21px] top-1 size-2.5 rounded-full ring-2 ring-surface-1 ${um.classes.split(" ")[0].replace("/15", "")}`} />
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border ${um.classes}`}>{um.label}</span>
                        <span className="text-[11px] text-muted-foreground">{new Date(u.created_at).toLocaleString("en-GB")}</span>
                      </div>
                      <div className="text-sm mt-1 whitespace-pre-wrap">{u.message}</div>
                      <AttachmentList items={u.attachments ?? []} />
                    </li>
                  );
                })}
              </ol>
            )}

            {canManage && (
              <div className="space-y-2 pt-3 border-t border-border">
                <h3 className="text-xs uppercase tracking-wider text-muted-foreground">Post update</h3>
                <div className="flex gap-2 flex-wrap">
                  {(Object.keys(STATUS_META) as IncidentStatus[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatus(s)}
                      className={`text-xs px-2.5 py-1 rounded border transition-colors ${
                        status === s ? STATUS_META[s].classes : "border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {STATUS_META[s].label}
                    </button>
                  ))}
                </div>
                <textarea
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  rows={3}
                  placeholder="What's the latest?"
                  className="w-full rounded-lg bg-surface-2 border border-border px-3 py-2 text-sm outline-none focus:border-primary resize-none"
                />
                <FilePicker files={updateFiles} setFiles={setUpdateFiles} disabled={posting} />
                <div className="flex justify-end">
                  <button
                    onClick={post}
                    disabled={posting || (!msg.trim() && updateFiles.length === 0)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-medium disabled:opacity-50"
                  >
                    {posting ? "Posting…" : "Post update"}
                  </button>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
    </>
  );
}

function IncidentEditor({
  incident,
  onClose,
  onSaved,
}: {
  incident?: Incident;
  onClose: () => void;
  onSaved: () => void;
}) {
  const createIncident = useServerFn(createIncidentWithPush);
  const updateIncident = useServerFn(updateIncidentWithPush);
  const [title, setTitle] = useState(incident?.title ?? "");
  const [description, setDescription] = useState(incident?.description ?? "");
  const [status, setStatus] = useState<IncidentStatus>(incident?.status ?? "investigating");
  const [initialUpdate, setInitialUpdate] = useState("");
  const [issueFiles, setIssueFiles] = useState<File[]>([]);
  const [updateFiles, setUpdateFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!title.trim()) return toast.error("Title required");
    setBusy(true);
    try {
      const issueUploads = issueFiles.length ? await uploadFiles(issueFiles) : [];
      if (incident) {
        const merged = [...(incident.attachments ?? []), ...issueUploads];
        await updateIncident({
          data: {
            incidentId: incident.id,
            title,
            description,
            status,
            attachments: merged,
            resolvedAt: status === "completed" ? (incident.resolved_at || new Date().toISOString()) : null,
            notify: false,
          },
        });
      } else {
        const updateUploads = updateFiles.length ? await uploadFiles(updateFiles) : [];
        await createIncident({
          data: {
            title,
            description,
            status,
            attachments: issueUploads,
            initialUpdate: initialUpdate.slice(0, 500),
            updateAttachments: updateUploads,
          },
        });
      }
      toast.success(incident ? "Issue updated" : "Issue created");
      onSaved();
      onClose();
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface-1 p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">{incident ? "Edit issue" : "Add issue"}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="size-5" /></button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted-foreground">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-2 border border-border text-sm outline-none focus:border-primary"
              placeholder="e.g. Login is failing for some users"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-2 border border-border text-sm outline-none focus:border-primary resize-none"
              placeholder="What's affected, scope, etc."
            />
          </div>
          {incident && incident.attachments?.length ? (
            <div>
              <label className="text-xs text-muted-foreground">Existing attachments</label>
              <AttachmentList items={incident.attachments} />
            </div>
          ) : null}
          <div>
            <label className="text-xs text-muted-foreground">Attachments</label>
            <div className="mt-1">
              <FilePicker files={issueFiles} setFiles={setIssueFiles} disabled={busy} />
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Status</label>
            <div className="flex gap-2 flex-wrap mt-1">
              {(Object.keys(STATUS_META) as IncidentStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  className={`text-xs px-2.5 py-1 rounded border transition-colors ${
                    status === s ? STATUS_META[s].classes : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {STATUS_META[s].label}
                </button>
              ))}
            </div>
          </div>
          {!incident && (
            <div>
              <label className="text-xs text-muted-foreground">Initial update (optional)</label>
              <textarea
                value={initialUpdate}
                onChange={(e) => setInitialUpdate(e.target.value)}
                rows={2}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-surface-2 border border-border text-sm outline-none focus:border-primary resize-none"
                placeholder="First update message"
              />
              <div className="mt-2">
                <FilePicker files={updateFiles} setFiles={setUpdateFiles} disabled={busy} />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-3 py-2 rounded-lg border border-border text-sm">Cancel</button>
          <button onClick={save} disabled={busy} className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50">
            {busy ? "Saving…" : incident ? "Save changes" : "Create issue"}
          </button>
        </div>
      </div>
    </div>
  );
}