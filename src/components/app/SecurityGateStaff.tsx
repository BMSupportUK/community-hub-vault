import { useEffect, useState } from "react";
import { Clock, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { securityGateStaff, type GateStaffMember } from "@/lib/security-gate-staff";
import { resolveAvatarUrl, roleFlashClass, useRoleFlashMap } from "@/lib/role-flash";
import { formatRoleLabel } from "@/lib/role-label";
import { Nameplate } from "./Nameplate";
import { DndCountdown } from "./DndCountdown";

/** Gate-only roster: never subscribes to or filters by Talk presence. */
export function SecurityGateStaff() {
  const [members, setMembers] = useState<GateStaffMember[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const roleMap = useRoleFlashMap();

  useEffect(() => {
    let alive = true;
    let running = false;
    let queued = false;
    const refresh = async () => {
      if (running) { queued = true; return; }
      running = true;
      try {
        const { data: shifts, error } = await supabase.from("shifts").select("user_id,clock_in,clock_out").is("clock_out", null);
        if (error) throw error;
        const ids = [...new Set((shifts ?? []).map((shift) => shift.user_id))];
        let roster: GateStaffMember[] = [];
        if (ids.length) {
          const [profiles, roles] = await Promise.all([
            supabase.from("profiles").select("id,username,display_name,avatar_url,equipped_nameplate_id").in("id", ids),
            supabase.from("user_roles").select("user_id,role").in("user_id", ids).in("role", ["admin", "management", "staff", "moderator"]),
          ]);
          if (profiles.error || roles.error) throw profiles.error ?? roles.error;
          roster = securityGateStaff(shifts ?? [], profiles.data ?? [], roles.data ?? []);
        }
        if (alive) { setMembers(roster); setLoaded(true); setFailed(false); }
      } catch (error) {
        console.error("Could not load security gate staff", error);
        if (alive) setFailed(true);
      } finally {
        running = false;
        if (alive && queued) { queued = false; void refresh(); }
      }
    };
    void refresh();
    const channel = supabase.channel(`security-gate-staff-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "shifts" }, () => void refresh())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "shifts" }, () => void refresh())
      .subscribe();
    const poll = setInterval(() => void refresh(), 20_000);
    const wake = () => { if (document.visibilityState === "visible") void refresh(); };
    window.addEventListener("focus", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      alive = false;
      clearInterval(poll);
      window.removeEventListener("focus", wake);
      document.removeEventListener("visibilitychange", wake);
      void supabase.removeChannel(channel);
    };
  }, []);

  return <section aria-label="Staff on shift" className="w-full min-w-0">
    <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
      <Users className="size-3.5" /> Staff on shift
    </div>
    {failed && <p role="status" className="px-2 py-3 text-xs text-muted-foreground">Staff list could not refresh. Retrying automatically.</p>}
    {!loaded && !failed && <p role="status" className="px-2 py-6 text-center text-xs text-muted-foreground">Loading staff on shift…</p>}
    {loaded && !failed && members.length === 0 && <p className="px-2 py-6 text-center text-xs text-muted-foreground">No staff signed in for a shift.</p>}
    <div className="space-y-2 py-2">
      {members.map((person) => {
        const name = person.display_name || person.username || "Staff";
        return <div key={person.id} className="flex min-w-0 items-start gap-2 rounded-md bg-surface px-2 py-2">
          <img src={resolveAvatarUrl(person.id, person.avatar_url, roleMap)} alt="" className="size-9 shrink-0 rounded-full object-cover" />
          <div className="min-w-0 flex-1">
            <Nameplate id={person.equipped_nameplate_id} className="block min-w-0 rounded-md px-2 py-1">
              <div className={`truncate text-xs font-semibold ${roleFlashClass(roleMap.get(person.id))}`}>{name}</div>
              <div className="text-[9px] uppercase tracking-wider">{formatRoleLabel(person.role)}</div>
            </Nameplate>
            <div className="mt-1 flex items-center gap-1 text-[10px] text-emerald-400"><Clock className="size-3" /> Signed in for shift</div>
            <DndCountdown userId={person.id} compact className="mt-1" />
          </div>
        </div>;
      })}
    </div>
  </section>;
}