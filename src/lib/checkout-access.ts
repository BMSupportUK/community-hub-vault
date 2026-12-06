export function canViewStaffCheckout(roles: readonly string[]): boolean {
  return roles.some((role) => ["admin", "management", "staff"].includes(role));
}

export function canCompleteCheckoutSteps(roles: readonly string[]): boolean {
  return roles.some((role) => ["admin", "management"].includes(role));
}

export function canCancelSecureOrder(roles: readonly string[], order: { status: string | null; paidAt: boolean; completedAt: boolean }): boolean {
  return roles.includes("admin") && order.status !== null && order.status !== "cancelled" && order.status !== "completed" && !order.paidAt && !order.completedAt;
}
