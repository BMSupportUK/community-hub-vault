import { describe, expect, test } from "bun:test";
import {
  MAINTENANCE_LEAD_MINUTES,
  formatMaintenanceTime,
  isoToUkLocalInput,
  maintenanceProblem,
  ukLocalToIso,
} from "../src/lib/status-maintenance";

describe("scheduled maintenance", () => {
  test("outage message goes up a few minutes before the start", () => {
    expect(MAINTENANCE_LEAD_MINUTES).toBe(5);
  });

  test("entered times are UK office time in winter and summer", () => {
    expect(ukLocalToIso("2026-12-12T02:00")).toBe("2026-12-12T02:00:00.000Z");
    expect(ukLocalToIso("2027-07-01T02:00")).toBe("2027-07-01T01:00:00.000Z");
    expect(isoToUkLocalInput("2027-07-01T01:00:00.000Z")).toBe("2027-07-01T02:00");
    expect(ukLocalToIso("nonsense")).toBeNull();
  });

  test("shows the day and date before the time", () => {
    expect(formatMaintenanceTime("2026-12-12T02:00:00.000Z")).toBe("Sat, 12 Dec 2026 · 02:00");
  });

  test("needs a description and a future date", () => {
    const now = Date.parse("2026-12-10T10:00:00Z");
    expect(maintenanceProblem("", "2026-12-12T02:00:00.000Z", now)).not.toBeNull();
    expect(maintenanceProblem("Server upgrade", null, now)).not.toBeNull();
    expect(maintenanceProblem("Server upgrade", "2026-12-10T09:59:00.000Z", now)).not.toBeNull();
    expect(maintenanceProblem("Server upgrade", "2026-12-12T02:00:00.000Z", now)).toBeNull();
  });
});
