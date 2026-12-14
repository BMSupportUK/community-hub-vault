import { describe, expect, test } from "bun:test";
import { screenShareInProgress, screenShareDestination, screenShareRequestDestination, canOpenTvRemoteOverview, canOpenDirectTvSession, canUseTvRemote, orderScreenShareAllowed } from "../src/lib/tv-remote";

describe("screen share destinations and overview access", () => {
  test("request box opens the linked secure order on Screen share", () => {
    expect(screenShareRequestDestination("order", "order-123")).toEqual({ to: "/admin-secure-page", search: { order: "order-123", tab: "screen" } });
  });
  test("request box opens the linked ticket screen, never TV Remote", () => {
    expect(screenShareRequestDestination("ticket", "ticket-456")).toEqual({ to: "/tickets", search: { id: "ticket-456", tab: "screen" } });
    expect(screenShareRequestDestination("order", null)).toBeNull();
  });
  test("order joins open the same order screen", () => {
    expect(screenShareDestination("order", "order-123")).toEqual({ to: "/screen-share/order/$orderId", params: { orderId: "order-123" } });
  });
  test("ticket joins open the same ticket screen", () => {
    expect(screenShareDestination("ticket", "ticket-456")).toEqual({ to: "/tickets", search: { id: "ticket-456", tab: "screen" } });
  });
  test("only admin can open the TV overview", () => {
    expect(canOpenTvRemoteOverview(["admin"])).toBe(true);
    for (const role of ["management", "staff", "moderator", "user"]) expect(canOpenTvRemoteOverview([role])).toBe(false);
  });
  test("staff and management retain order and ticket help", () => {
    expect(canUseTvRemote(["staff"])).toBe(true);
    expect(canUseTvRemote(["management"])).toBe(true);
  });
  test("direct code sessions open for the staff member who claimed them", () => {
    expect(canOpenDirectTvSession(["staff"], "staff-1", "staff-1", "claimed")).toBe(true);
    expect(canOpenDirectTvSession(["management"], "staff-1", "staff-1", "active")).toBe(true);
    expect(canOpenDirectTvSession(["staff"], "staff-2", "staff-1", "claimed")).toBe(false);
    expect(canOpenDirectTvSession(["management"], "staff-2", "staff-1", "active")).toBe(false);
    expect(canOpenDirectTvSession(["staff"], null, "staff-1", "pending")).toBe(false);
    expect(canOpenDirectTvSession(["moderator"], "staff-1", "staff-1", "claimed")).toBe(false);
    expect(canOpenDirectTvSession(["admin"], null, "admin-1", "pending")).toBe(true);
  });
});

describe("repeat screen share requests", () => {
  test("customers can start order sharing themselves without a staff invite", () => {
    expect(orderScreenShareAllowed(false, null)).toBe(true);
    expect(orderScreenShareAllowed(false, "ended")).toBe(true);
  });
  test("an ended session allows another request immediately", () => {
    expect(screenShareInProgress("ended")).toBe(false);
    expect(screenShareInProgress(null)).toBe(false);
  });
  test("an expired session allows another request", () => {
    expect(screenShareInProgress("expired")).toBe(false);
  });
  test("a waiting or connected session remains in progress", () => {
    for (const status of ["pending", "claimed", "active"]) {
      expect(screenShareInProgress(status)).toBe(true);
    }
  });
});