import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { contentIsUnread, latestContentRead, readableContentSection } from "../src/lib/new-content-read";

test("earlier Talk reads count only additions since the last read, not all retained posters", () => {
  const marker = latestContentRead(undefined, "2027-01-02T12:00:00Z");
  const dates = ["2027-01-01T12:00:00Z", "2027-01-02T12:00:00Z", "2027-01-02T12:01:00Z"];
  expect(dates.filter((date) => contentIsUnread(date, marker))).toEqual(["2027-01-02T12:01:00Z"]);
  expect(latestContentRead("2027-01-02T13:00:00Z", marker)).toBe("2027-01-02T13:00:00Z");
  expect(latestContentRead("2027-01-02T11:00:00Z", marker)).toBe(marker);
});

test("reading a section clears existing items but a later addition is unread", () => {
  expect(contentIsUnread("2027-01-02T12:00:00Z")).toBe(true);
  expect(contentIsUnread("2027-01-02T12:00:00Z", "2027-01-02T12:00:00Z")).toBe(false);
  expect(contentIsUnread("2027-01-02T12:01:00Z", "2027-01-02T12:00:00Z")).toBe(true);
  expect(contentIsUnread("2027-01-02T12:00:00Z", undefined, "2027-01-02T12:02:00Z")).toBe(false);
});
test("Welcome never clears any content section", () => {
  expect(readableContentSection("welcome")).toBe(false);
  for (const section of ["channel", "category", "movies", "series"] as const) expect(readableContentSection(section)).toBe(true);
});
test("saved section reads are private, independent and never move backwards", async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE TABLE profiles(id uuid PRIMARY KEY); INSERT INTO profiles VALUES ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');`);
    await db.exec(readFileSync("drizzle/migrations/0456_new_content_section_reads.sql", "utf8"));
    await db.exec("SET test.uid='11111111-1111-4111-8111-111111111111'");
    await db.query("SELECT mark_new_content_section_read('movies','2026-12-30T12:00:00Z')");
    await db.query("SELECT mark_new_content_section_read('movies','2026-12-29T12:00:00Z')");
    const rows = (await db.query<{section:string;read_at:Date}>("SELECT section,read_at FROM new_content_section_reads")).rows;
    expect(rows).toHaveLength(1);
    expect(rows[0]!.section).toBe("movies");
    expect(new Date(rows[0]!.read_at).toISOString()).toBe("2026-12-30T12:00:00.000Z");
    await db.exec("GRANT USAGE ON SCHEMA auth TO authenticated; GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated; SET ROLE authenticated; SET test.uid='22222222-2222-4222-8222-222222222222'");
    expect((await db.query("SELECT * FROM new_content_section_reads")).rows).toHaveLength(0);
    await db.query("SELECT mark_new_content_section_read('series','2026-12-30T12:00:00Z')");
    expect((await db.query<{section:string}>("SELECT section FROM new_content_section_reads")).rows).toEqual([{section:"series"}]);
    await expect(db.query("SELECT mark_new_content_section_read('welcome',now())")).rejects.toThrow("Invalid section");
    await db.exec("SET test.uid=''");
    await expect(db.query("SELECT mark_new_content_section_read('movies',now())")).rejects.toThrow("Sign in required");
  } finally { await db.close(); }
}, 20000);
