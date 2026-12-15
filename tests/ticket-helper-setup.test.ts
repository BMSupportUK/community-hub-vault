import { expect, test } from "bun:test";
import { helperReadyTicketMessage, normalizeHelperCode, validateHelperCode } from "../src/lib/ticket-helper-setup";

test("normalizes Helper code to at most six digits", () => {
  expect(normalizeHelperCode(" 246-8109 ")).toBe("246810");
  expect(normalizeHelperCode("abc")).toBe("");
});

test("validates blank or six-digit Helper codes and rejects partial codes", () => {
  expect(validateHelperCode("")).toEqual({ ok: true, code: "" });
  expect(validateHelperCode("246 810")).toEqual({ ok: true, code: "246810" });
  expect(validateHelperCode("1234")).toEqual({
    ok: false,
    error: "Enter all 6 digits shown on your Device, or leave it blank to share the code in chat.",
  });
});

test("formats the pending-ticket confirmation message with or without a Helper code", () => {
  expect(helperReadyTicketMessage("246810")).toContain("Helper code: 246 810.");
  expect(helperReadyTicketMessage("")).toContain("six-digit code ready");
});