import { describe, expect, it } from "bun:test";
import { canViewStaffCheckout, canCompleteCheckoutSteps, canCancelSecureOrder } from "../src/lib/checkout-access";
describe("staff secure checkout permissions", () => {
  it("allows staff checkout viewing, chat and link sharing, but not members", () => {
    expect(canViewStaffCheckout(["staff"])).toBe(true);
    expect(canViewStaffCheckout(["member", "subscriber"])).toBe(false);
    expect(canViewStaffCheckout(["boro_fan_zone_moderator"])).toBe(false);
  });
  it("prohibits staff advancing or completing checkout steps", () => {
    expect(canCompleteCheckoutSteps(["staff"])).toBe(false);
    expect(canCompleteCheckoutSteps(["staff", "subscriber"])).toBe(false);
    expect(canCompleteCheckoutSteps(["moderator"])).toBe(false);
  });
  it("preserves admin and management completion access", () => {
    expect(canCompleteCheckoutSteps(["admin", "staff"])).toBe(true);
    expect(canCompleteCheckoutSteps(["management", "staff"])).toBe(true);
  });
  it("only admins can cancel an unpaid secure order", () => {
    const order = { status: "pending", paidAt: false, completedAt: false };
    expect(canCancelSecureOrder(["admin"], order)).toBe(true);
    for (const role of ["management", "staff", "moderator", "member"]) {
      expect(canCancelSecureOrder([role], order)).toBe(false);
    }
  });
  it("preserves existing paid, completed and cancelled order protection", () => {
    expect(canCancelSecureOrder(["admin"], { status: "paid", paidAt: true, completedAt: false })).toBe(false);
    expect(canCancelSecureOrder(["admin"], { status: "completed", paidAt: false, completedAt: false })).toBe(false);
    expect(canCancelSecureOrder(["admin"], { status: "pending", paidAt: false, completedAt: true })).toBe(false);
    expect(canCancelSecureOrder(["admin"], { status: "cancelled", paidAt: false, completedAt: false })).toBe(false);
    expect(canCancelSecureOrder(["admin"], { status: null, paidAt: false, completedAt: false })).toBe(false);
  });
});
