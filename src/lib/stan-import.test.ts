// @ts-nocheck — bun:test types are not part of the app typecheck; tests run with `bun test`.
import { describe, expect, it } from "bun:test";
import { checkSportsImport } from "./sports-import-check";

const post = `# STAN

4K • Everton v Liverpool - Premier League Matchweek 12 2026/2027
 - 29-11-2026 11:50 AM until 29-11-2026 2:03 PM - Stan 3 HD

Dubai • Day 2 (Session 3) - World Rugby Sevens Series 2026/27
 - 29-11-2026 12:40 PM until 29-11-2026 4:09 PM - Stan 2 HD

PL Weekend Wrap: Matchweek 12 - Nov 30
- 29-11-2026 7:00 PM until 29-11-2026 9:13 PM - Stan 1 HD`;

describe("Stan import", () => {
  it("keeps bullet and date words in event names and passes the check", () => {
    const r = checkSportsImport(post, "gmt", Date.parse("2026-11-29T09:00:00Z"));
    expect(r.issues).toEqual([]);
    expect(r.events.map((e) => e.channels)).toEqual([["Stan 3 HD"], ["Stan 2 HD"], ["Stan 1 HD"]]);
    expect(r.events[0].title).toContain("Everton v Liverpool");
  });
});
