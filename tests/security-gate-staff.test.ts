import { expect, test } from "bun:test";
import { securityGateStaff, type GateStaffProfile } from "../src/lib/security-gate-staff";

const profile = (id: string): GateStaffProfile => ({ id, username: id, display_name: null, avatar_url: null, equipped_nameplate_id: null });
const open = (user_id: string) => ({ user_id, clock_in: "2026-12-14T08:50:00Z", clock_out: null });

test("staff clocked in appear without any Talk presence", () => {
  expect(securityGateStaff([open("owner"), open("staff")], [profile("owner"), profile("staff")], [{ user_id: "owner", role: "admin" }, { user_id: "staff", role: "staff" }]).map((p) => p.id)).toEqual(["owner", "staff"]);
});
test("clocked-out staff and staff with no shift are excluded", () => {
  expect(securityGateStaff([{ ...open("staff"), clock_out: "2026-12-14T09:00:00Z" }], [profile("staff"), profile("other")], [{ user_id: "staff", role: "staff" }, { user_id: "other", role: "staff" }])).toEqual([]);
});
test("non-staff open shifts never enter the gate roster", () => {
  expect(securityGateStaff([open("member")], [profile("member")], [{ user_id: "member", role: "member" }])).toEqual([]);
});
test("duplicate shifts and roles produce one card with highest staff role", () => {
  const rows = securityGateStaff([open("staff"), { ...open("staff"), clock_in: "2026-12-14T08:51:00Z" }], [profile("staff")], [{ user_id: "staff", role: "staff" }, { user_id: "staff", role: "management" }]);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ role: "management", clock_in: "2026-12-14T08:51:00Z" });
});