/** Page access comes from verified account roles, never a browser unlock flag. */
export function canAccessCustomerAdministration(roles: readonly string[]): boolean {
  return roles.some(role => role === "admin" || role === "management");
}
