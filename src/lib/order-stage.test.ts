// @ts-expect-error Bun supplies test types at runtime in this project.
import { describe, expect, it } from "bun:test";
import { orderStage } from "./order-stage";

describe("orderStage", () => {
  it("completed orders go to Complete", () => expect(orderStage({ status: "completed", paid_at: "x", completed_at: "x" })).toBe("complete"));
  it("paid but not completed goes to Awaiting account setup", () => expect(orderStage({ status: "paid", paid_at: "x", completed_at: null })).toBe("setup"));
  it("unpaid goes to Awaiting payment", () => expect(orderStage({ status: "pending", paid_at: null, completed_at: null })).toBe("payment"));
  it("renewed but unpaid goes to its own tab", () => expect(orderStage({ status: "pending", paid_at: null, completed_at: null }, "2026-12-01")).toBe("renewed"));
  it("renewed and paid goes to Awaiting account setup", () => expect(orderStage({ status: "paid", paid_at: "x", completed_at: null }, "2026-12-01")).toBe("setup"));
  it("cancelled stays out of the three tabs", () => expect(orderStage({ status: "cancelled", paid_at: null, completed_at: null })).toBe("cancelled"));
});
