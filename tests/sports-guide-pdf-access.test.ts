import { describe, expect, test } from "bun:test";
import { canReadSportsGuidePdf } from "../src/lib/sports-guide-pdf";

describe("private sports PDF page access", () => {
  test("owner retains access when no roles are ticked", () => {
    expect(canReadSportsGuidePdf(["admin"], [])).toBe(true);
  });
  test("the selected subscriber role can read the guide", () => {
    expect(canReadSportsGuidePdf(["subscriber"], ["subscriber", "staff"])).toBe(true);
  });
  test("an unselected member role cannot read the guide", () => {
    expect(canReadSportsGuidePdf(["member"], ["subscriber", "staff"])).toBe(false);
  });
  test("no ticked roles does not grant staff access", () => {
    expect(canReadSportsGuidePdf(["staff"], [])).toBe(false);
  });
});