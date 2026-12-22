import { expect, test } from "bun:test";
import { checkSportsImport } from "../src/lib/sports-import-check";

const nowMs = Date.parse("2026-12-22T08:13:00Z");
const raw = [
  "**## PEACOCK**",
  "",
  "`Tuesday, 22nd December`",
  "",
  "Morning News Now LL 12.22.26 ",
  "- 22-12-2026 11:00 AM until 22-12-2026 10:30 PM - PEACOCK 3 HD",
  "",
  "W Slalom: Courchevel Run 1 ",
  "HD",
  "- 22-12-2026 4:45 PM until 22-12-2026 6:45 PM - PEACOCK 4 HD",
  "",
  "Inter vs. Lazio (Español) ",
  "- 22-12-2026 7:30 PM until 22-12-2026 11:00 PM - PEACOCK 2 HD",
].join("\n");

test("a quality tag wrapped onto its own line never becomes the event name", () => {
  const result = checkSportsImport(raw, null, nowMs, "Peacock");
  expect(result.errors).toBe(0);
  expect(result.events.map((e) => e.title)).toEqual([
    "Morning News Now LL 12.22.26",
    "W Slalom: Courchevel Run 1",
    "Inter v Lazio (Español)",
  ]);
  expect(result.events.map((e) => e.channels)).toEqual([["PEACOCK 3 HD"], ["PEACOCK 4 HD"], ["PEACOCK 2 HD"]]);
});
