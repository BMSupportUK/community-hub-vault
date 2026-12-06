import { test } from "node:test";
import { strict as assert } from "node:assert";
import { canAccessCustomerAdministration } from "./customer-admin-access";

test("authenticated admin can open Orders and Customers without a page PIN grant", () => {
  assert.equal(canAccessCustomerAdministration(["admin"]), true);
});
test("existing management access remains available without a page PIN grant", () => {
  assert.equal(canAccessCustomerAdministration(["management"]), true);
});
test("customer and ordinary staff sessions do not gain customer administration access", () => {
  for (const roles of [[], ["member"], ["staff"], ["moderator"], ["nonsubscriber"]]) {
    assert.equal(canAccessCustomerAdministration(roles), false);
  }
});
