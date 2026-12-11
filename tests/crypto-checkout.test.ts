import { test, expect } from "bun:test";
import { ORDER_PAY_OPTIONS, cryptoCurrencyLabel, cryptoFundsSeen, cryptoPaymentOpen, cryptoUnderpaid } from "../src/lib/crypto-checkout";

test("placing an order asks bank or card as option 1 and crypto as option 2", () => {
  expect(ORDER_PAY_OPTIONS.map((o) => [o.number, o.value, o.label])).toEqual([[1, "stripe", "Bank or card"], [2, "crypto", "Crypto (USDT)"]]);
});
test("a payment address is reused only while it can still be paid", () => {
  expect(cryptoPaymentOpen("waiting")).toBe(true);
  expect(cryptoPaymentOpen("partially_paid")).toBe(true);
  expect(cryptoPaymentOpen("expired")).toBe(false);
  expect(cryptoPaymentOpen("finished")).toBe(false);
  expect(cryptoPaymentOpen("invoice_created")).toBe(false);
});
test("only coins seen on the network block paying another way", () => {
  expect(cryptoFundsSeen("waiting")).toBe(false);
  expect(cryptoFundsSeen("confirming")).toBe(true);
  expect(cryptoFundsSeen("expired")).toBe(false);
});
test("a short payment is never treated as paid", () => {
  expect(cryptoUnderpaid(80, 86.2)).toBe(true);
  expect(cryptoUnderpaid(86.2, 86.2)).toBe(false);
  expect(cryptoUnderpaid(85.6, 86.2)).toBe(false);
  expect(cryptoUnderpaid(0, 86.2)).toBe(false);
});
test("the network is named for the customer", () => {
  expect(cryptoCurrencyLabel("usdterc20")).toEqual({ currency: "USDT", network: "Ethereum (ERC20)" });
});
