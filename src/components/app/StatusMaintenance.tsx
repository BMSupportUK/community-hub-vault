import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Pencil, Plus, Trash2, Wrench, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import {
  MAINTENANCE_LEAD_MINUTES,
  formatMaintenanceTime,
  isoToUkLocalInput,
  maintenanceProblem,
  ukLocalToIso,
} from "@/lib/status-maintenance";

export interface Maintenance {
  id: string;
  title: string;
  details: string | null;
  starts_at: string;
}

/** Maintenance that has not yet become an outage message, soonest first. */
export function useUpcomingMaintenance() {
  const [items, setItems] = useState<Maintenance[] | null>(null);
  const reload = useCallback(async () => {
    const { data } = await supabase
      .from("status_maintenance")
      .select("id, title, details, starts_at")
      .is("activated_at", null)
      .order("starts_at", { ascending: true });
    setItems((data as Maintenance[] | null) ?? []);
  }, []);
  useEffect(() => {
    reload();
    const timer = setInterval(reload, 60_000);
    return () => clearInterval(timer);
  }, [reload]);
  return { items, reload };
}

export function MaintenanceList({
  items,
  canManage,
  reload,
}: {
  items: Maintenance[] | null;
  canManage: boolean;
  reload: () => void;
}) {
  const [editor, setEditor] = useState<{ open: boolean; item?: Maintenance }>({ open: false });

  const remove = async (item: Maintenance) => {
    if (!confirm(`Remove "${item.title}"? No outage message will be posted for it.`)) return;
    const { error } = await supabase.from("status_maintenance").delete().eq("id", item.id);
    if (error) toast.error(error.message);
    else toast.success("Maintenance removed");
    reload();
  };

  return (
    <div className="space-y-4">
      {canManage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-500/30 bg-purple-950/50 p-4">
          <p className="min-w-0 flex-1 text-sm text-muted-foreground">
            An outage message is posted automatically {MAINTENANCE_LEAD_MINUTES} minutes before each start time, and
            everyone with outage alerts switched on is notified.
          </p>
          <button
            type="button"
            onClick={() => setEditor({ open: true })}
            className="flex shrink-0 items-center gap-2 rounded-lg bg-gradient-accent px-4 py-2 text-sm font-medium text-white shadow-glow hover:opacity-90"
          >
            <Plus className="size-4" /> Schedule maintenance
          </button>
        </div>
      )}

      {items === null ? null : items.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted-foreground">No maintenance is planned.</div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-3 rounded-2xl border border-amber-400/30 bg-purple-950/60 p-4 backdrop-blur-md"
            >
              <div className="flex items-start gap-3">
                <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-amber-400/40 bg-amber-400/15 text-amber-200">
                  <Wrench className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display font-semibold leading-snug text-purple-50">{item.title}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-amber-200">
                    <CalendarClock className="size-3.5 shrink-0" />
                    <span>{formatMaintenanceTime(item.starts_at)} UK time</span>
                  </p>
                </div>
              </div>
              {item.details && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{item.details}</p>}
              {canManage && (
                <div className="flex gap-2 border-t border-border/50 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditor({ open: true, item })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs hover:border-primary"
                  >
                    <Pencil className="size-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:border-destructive hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {editor.open && (
        <MaintenanceEditor item={editor.item} onClose={() => setEditor({ open: false })} onSaved={reload} />
      )}
    </div>
  );
}

function MaintenanceEditor({
  item,
  onClose,
  onSaved,
}: {
  item?: Maintenance;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const [title, setTitle] = useState(item?.title ?? "");
  const [details, setDetails] = useState(item?.details ?? "");
  const [when, setWhen] = useState(item ? isoToUkLocalInput(item.starts_at) : "");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const startsAt = ukLocalToIso(when);
    const problem = maintenanceProblem(title, startsAt, Date.now());
    if (problem || !startsAt) return toast.error(problem ?? "Choose the date and time");
    if (!user) return;
    setBusy(true);
    const row = { title: title.trim(), details: details.trim().slice(0, 5000) || null, starts_at: startsAt };
    const { error } = item
      ? await supabase.from("status_maintenance").update(row).eq("id", item.id)
      : await supabase.from("status_maintenance").insert({ ...row, created_by: user.id });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(item ? "Maintenance updated" : "Maintenance scheduled");
    onSaved();
    onClose();
  };

  const field = "w-full mt-1 px-3 py-2 rounded-lg bg-surface-2 border border-border text-sm outline-none focus:border-primary";
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={item ? "Edit maintenance" : "Schedule maintenance"}
        className="max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-border bg-surface-1 p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">{item ? "Edit maintenance" : "Schedule maintenance"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-muted-foreground hover:text-foreground">
            <X className="size-5" />
          </button>
        </div>
        <div className="space-y-3">
          <div>
            <label htmlFor="maint-title" className="text-xs text-muted-foreground">What's happening</label>
            <input
              id="maint-title"
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
              className={field}
              placeholder="e.g. Server upgrade"
            />
          </div>
          <div>
            <label htmlFor="maint-when" className="text-xs text-muted-foreground">Start date and time (UK time)</label>
            <input
              id="maint-when"
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="maint-details" className="text-xs text-muted-foreground">Details (optional)</label>
            <textarea
              id="maint-details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={4}
              className={`${field} resize-none`}
              placeholder="What's affected and how long it should take"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            The outage message goes up by itself {MAINTENANCE_LEAD_MINUTES} minutes before this time. Mark it Completed
            from Active Issues when the work is finished.
          </p>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-border px-3 py-2 text-sm">Cancel</button>
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {busy ? "Saving…" : item ? "Save changes" : "Schedule"}
          </button>
        </div>
      </div>
    </div>
  );
}
