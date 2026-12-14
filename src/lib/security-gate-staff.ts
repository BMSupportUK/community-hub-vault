export type GateShift = { user_id: string; clock_in: string; clock_out: string | null };
export type GateStaffProfile = { id: string; username: string | null; display_name: string | null; avatar_url: string | null; equipped_nameplate_id: string | null };
export type GateStaffMember = GateStaffProfile & { role: string; clock_in: string };
const roles = ["admin", "management", "staff", "moderator"];

/** Only actual open staff shifts count; Talk presence is intentionally irrelevant. */
export function securityGateStaff(shifts: GateShift[], profiles: GateStaffProfile[], roleRows: { user_id: string; role: string }[]): GateStaffMember[] {
  const bestRoles = new Map<string, string>();
  for (const row of roleRows) {
    if (!roles.includes(row.role)) continue;
    const current = bestRoles.get(row.user_id);
    if (!current || roles.indexOf(row.role) < roles.indexOf(current)) bestRoles.set(row.user_id, row.role);
  }
  const profileMap = new Map(profiles.map((profile) => [profile.id, profile]));
  const members = new Map<string, GateStaffMember>();
  for (const shift of shifts) {
    const role = bestRoles.get(shift.user_id);
    const profile = profileMap.get(shift.user_id);
    if (shift.clock_out !== null || !role || !profile) continue;
    const existing = members.get(shift.user_id);
    if (!existing || shift.clock_in > existing.clock_in) members.set(shift.user_id, { ...profile, role, clock_in: shift.clock_in });
  }
  return [...members.values()].sort((a, b) => roles.indexOf(a.role) - roles.indexOf(b.role)
    || (a.display_name || a.username || "Staff").localeCompare(b.display_name || b.username || "Staff") || a.id.localeCompare(b.id));
}