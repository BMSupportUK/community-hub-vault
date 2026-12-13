/**
 * One purchase per order: every order holds a single package, quantity 1.
 * Shared by the shop basket and the staff order page; the database enforces the same rule.
 */
export const SINGLE_PURCHASE_MESSAGE = "Only one package can be bought per order. Place a separate order for another one.";

/** Choosing a package replaces whatever was chosen before, always at quantity 1. */
export function chooseSinglePurchase(productId: string): Record<string, number> {
  return { [productId]: 1 };
}

/** Null when the lines are one package at quantity 1, otherwise the message to show. */
export function singlePurchaseError(lines: { quantity: number }[]): string | null {
  if (lines.length === 1 && lines[0]?.quantity === 1) return null;
  return lines.length === 0 ? "Pick a package" : SINGLE_PURCHASE_MESSAGE;
}
