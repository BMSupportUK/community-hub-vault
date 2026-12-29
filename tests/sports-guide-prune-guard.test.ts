import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("sports guide prune concurrency guard", () => {
  test("prune_sports_blog_body checks _expected_body before overwriting body", () => {
    const sql = readFileSync("drizzle/migrations/0445_prune_sports_blog_body_guard.sql", "utf8");
    expect(sql).toContain("_expected_body text DEFAULT NULL");
    expect(sql).toContain("body IS NOT DISTINCT FROM _expected_body");
    expect(sql).toContain("REVOKE ALL ON FUNCTION public.prune_sports_blog_body(uuid, text, text) FROM PUBLIC, anon, authenticated");
    expect(sql).toContain("GRANT EXECUTE ON FUNCTION public.prune_sports_blog_body(uuid, text, text) TO service_role");
  });

  test("pruneStaleSportsGuides passes the read body as _expected_body and checks the boolean result", () => {
    const src = readFileSync("src/lib/sports-guide-prune.functions.ts", "utf8");
    expect(src).toContain("_expected_body: row.body");
    expect(src).toContain("if (!upErr && pruned) cleared += 1;");
  });
});