/** Gate conversations are staff work; membership decisions are owner/management work. */
export function securityGateAccess(roles: readonly string[]) {
  return {
    chat: roles.some((role) => ["admin", "management", "staff", "moderator"].includes(role)),
    decide: roles.some((role) => ["admin", "management"].includes(role)),
  };
}