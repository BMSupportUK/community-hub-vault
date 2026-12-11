/** Client-safe rules for the built-in USDT payment panel on the secure order page. */
export type CryptoCheckout = {
  paymentId: string;
  address: string;
  /** Exact amount to send, as the provider quoted it. */
  amount: string;
  currency: string;
  network: string;
  status: string;
  actuallyPaid: number;
  expiresAt: string | null;
};

/** The two questions asked when an order is placed: option 1 bank or card, option 2 crypto. */
export const ORDER_PAY_OPTIONS = [
  { value: "stripe", number: 1, label: "Bank or card", hint: "Pay by bank or by card on your secure order page." },
  { value: "crypto", number: 2, label: "Crypto (USDT)", hint: "Send USDT from your own wallet on your secure order page." },
] as const;
export type OrderPayOption = (typeof ORDER_PAY_OPTIONS)[number]["value"];

const OPEN = ["waiting", "confirming", "confirmed", "sending", "partially_paid"];

/** A payment address the customer can still send to (or has already sent to). */
export function cryptoPaymentOpen(status: unknown): boolean {
  return OPEN.includes(String(status ?? "").toLowerCase());
}

/** Coins have been seen for this payment, so another method must not be started. */
export function cryptoFundsSeen(status: unknown): boolean {
  return cryptoPaymentOpen(status) && String(status ?? "").toLowerCase() !== "waiting";
}

/** Never mark an order paid on a short payment (1% tolerance for network rounding). */
export function cryptoUnderpaid(actuallyPaid: number, expected: number): boolean {
  return expected > 0 && actuallyPaid > 0 && actuallyPaid < expected * 0.99;
}

export function cryptoStatusText(status: unknown): string {
  switch (String(status ?? "").toLowerCase()) {
    case "waiting": return "Waiting for your payment";
    case "confirming": return "Payment seen – confirming on the network";
    case "confirmed":
    case "sending": return "Payment confirmed – finishing up";
    case "partially_paid": return "Part of the payment has arrived";
    case "finished": return "Payment received";
    case "expired": return "This payment address has expired";
    case "failed": return "The payment failed";
    case "refunded": return "The payment was refunded";
    default: return "Checking your payment";
  }
}

/** "USDTERC20" → { currency: "USDT", network: "Ethereum (ERC20)" }. */
export function cryptoCurrencyLabel(payCurrency: unknown): { currency: string; network: string } {
  const code = String(payCurrency ?? "").toUpperCase();
  if (code === "USDTERC20" || code === "USDT") return { currency: "USDT", network: "Ethereum (ERC20)" };
  if (code === "USDTTRC20") return { currency: "USDT", network: "Tron (TRC20)" };
  return { currency: code || "USDT", network: code.startsWith("USDT") ? code.slice(4) : code };
}
