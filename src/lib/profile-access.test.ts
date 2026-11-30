// @ts-nocheck — tests run with bun test, matching the project's test convention.
import { expect, test } from "bun:test";
import { customerActionAllowed, staffPasswordReturnAllowed } from "./profile-access";

test("customer scope denies staff administration even for the original owner", () => {
  expect(customerActionAllowed("deleteMember")).toBe(false);
  expect(customerActionAllowed("unlockWithStaffPin")).toBe(false);
  expect(customerActionAllowed("startCustomerAccountSwitch")).toBe(false);
});
test("customer scope permits its own portal and password-gated profile return", () => {
  expect(customerActionAllowed("readPortalCredentials")).toBe(true);
  expect(customerActionAllowed("restoreStaffProfile")).toBe(true);
});
test("unregistered actions fail closed", () => {
  expect(customerActionAllowed("newPrivilegedAction")).toBe(false);
});
test("customers can view and move their VPN but cannot start website VPN purchases", () => {
  expect(customerActionAllowed("vpnShopDevices")).toBe(true);
  expect(customerActionAllowed("vpnShopMove")).toBe(true);
  expect(customerActionAllowed("vpnShopServers")).toBe(true);
  expect(customerActionAllowed("vpnShopStart")).toBe(false);
});
test("staff return requires a successful password for the same owner", () => {
  expect(staffPasswordReturnAllowed("owner", "owner", null, false, "aal1")).toBe(true);
  expect(staffPasswordReturnAllowed("owner", "owner", new Error("Wrong password"), false, "aal1")).toBe(false);
  expect(staffPasswordReturnAllowed("owner", "other", null, false, "aal1")).toBe(false);
});
test("staff return preserves existing two-factor requirements", () => {
  expect(staffPasswordReturnAllowed("owner", "owner", null, true, "aal1")).toBe(false);
  expect(staffPasswordReturnAllowed("owner", "owner", null, true, "aal2")).toBe(true);
});