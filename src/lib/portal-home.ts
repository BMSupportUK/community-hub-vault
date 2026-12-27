import type { AppRole } from "@/hooks/use-auth";

const STAFF_ROLES: AppRole[] = ["admin", "management", "staff", "moderator"];

/** Talk is available to approved BM Support customers and staff; individual channels retain their own permissions. */
export function isTalkUser(roles: readonly string[]) {
  if (roles.some((role) => role === "pending" || role === "banned" || role === "rejected")) return false;
  return roles.some((role) => [...STAFF_ROLES, "member", "subscriber", "nonsubscriber"].includes(role));
}

export function isStaffPortalUser(roles: readonly string[]) {
  return roles.some((r) => (STAFF_ROLES as string[]).includes(r));
}

/** Where a signed-in BM Support user lands: staff go to the Staff Portal, everyone else the Customer Portal. */
export function portalHomePath(roles: readonly string[]): "/staff-portal" | "/portal" {
  return isStaffPortalUser(roles) ? "/staff-portal" : "/portal";
}
