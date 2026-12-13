import { describe, expect, test } from "bun:test";
import { chooseSinglePurchase, singlePurchaseError, SINGLE_PURCHASE_MESSAGE } from "../src/lib/single-purchase";

describe("one purchase per order", () => {
  test("choosing a package replaces the previous one at quantity 1", () => {
    expect(chooseSinglePurchase("b")).toEqual({ b: 1 });
  });
  test("one package at quantity 1 is allowed", () => {
    expect(singlePurchaseError([{ quantity: 1 }])).toBeNull();
  });
  test("two of the same package is refused", () => {
    expect(singlePurchaseError([{ quantity: 2 }])).toBe(SINGLE_PURCHASE_MESSAGE);
  });
  test("two different packages are refused", () => {
    expect(singlePurchaseError([{ quantity: 1 }, { quantity: 1 }])).toBe(SINGLE_PURCHASE_MESSAGE);
  });
  test("an empty order is refused", () => {
    expect(singlePurchaseError([])).toBe("Pick a package");
  });
});
