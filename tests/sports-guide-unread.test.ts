import { beforeAll, afterAll, expect, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const db = new PGlite();
const owner = "00000000-0000-0000-0000-000000000001";
const other = "00000000-0000-0000-0000-000000000002";
beforeAll(async () => {
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE SCHEMA auth; CREATE SCHEMA realtime;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT current_setting('test.uid')::uuid$$;
    CREATE FUNCTION realtime.topic() RETURNS text LANGUAGE sql AS $$SELECT ''::text$$;
    CREATE TABLE realtime.messages(id integer);
    CREATE TABLE realtime.signals(payload jsonb,event text,topic text,private boolean);
    CREATE FUNCTION realtime.send(jsonb,text,text,boolean) RETURNS void LANGUAGE sql AS $$INSERT INTO realtime.signals VALUES ($1,$2,$3,$4)$$;
    CREATE TABLE profiles(id uuid PRIMARY KEY,sports_blogs_baseline_at timestamptz);
    CREATE TABLE sports_blogs(id uuid PRIMARY KEY,published boolean,body text,updated_at timestamptz,created_at timestamptz);
    CREATE TABLE sports_blog_reads(user_id uuid,blog_id uuid,read_at timestamptz,PRIMARY KEY(user_id,blog_id));
    SET test.uid='${owner}';
    INSERT INTO profiles VALUES ('${owner}','2026-12-30'),('${other}','2026-12-30');`);
  await db.exec(readFileSync(new URL("../drizzle/migrations/0447_sports_guide_unread_badge.sql", import.meta.url), "utf8"));
});
afterAll(async () => { await db.close(); });
async function seed() {
  await db.exec(`TRUNCATE sports_blog_reads,sports_blogs,realtime.signals;
    SET test.uid='${owner}';
    UPDATE profiles SET sports_blogs_baseline_at='2026-12-30';
    INSERT INTO sports_blogs VALUES
    ('00000000-0000-0000-0000-000000000011',true,'<div>15:00 GMT</div><div>Match</div>','2026-12-31','2026-12-31'),
    ('00000000-0000-0000-0000-000000000012',true,'<br>','2026-12-31','2026-12-31'),
    ('00000000-0000-0000-0000-000000000013',false,'15:00 GMT','2026-12-31','2026-12-31'),
    ('00000000-0000-0000-0000-000000000014',true,'15:00 GMT','2026-12-29','2026-12-29');`);
}
async function count() {
  return Number((await db.query<{ count: number }>("SELECT sports_guide_unread_count() AS count")).rows[0]?.count);
}
test("counts unread published listings, not empty guides, drafts or pre-baseline guides", async () => {
  await seed(); expect(await count()).toBe(1);
});
test("opening a guide reduces its owner's count, but not another person's", async () => {
  await seed();
  await db.exec(`INSERT INTO sports_blog_reads VALUES ('${owner}','00000000-0000-0000-0000-000000000011','2026-12-31 01:00');`);
  expect(await count()).toBe(0);
  await db.exec(`SET test.uid='${other}'`); expect(await count()).toBe(1);
});
test("updating a read guide makes it unread again", async () => {
  await seed();
  await db.exec(`INSERT INTO sports_blog_reads VALUES ('${owner}','00000000-0000-0000-0000-000000000011','2026-12-31 01:00');
    UPDATE sports_blogs SET updated_at='2026-12-31 02:00' WHERE id='00000000-0000-0000-0000-000000000011';`);
  expect(await count()).toBe(1);
});
test("mark all read clears the count and rings only the owner's private topic", async () => {
  await seed(); await db.exec("TRUNCATE realtime.signals");
  await db.exec(`INSERT INTO sports_blog_reads SELECT '${owner}',id,'2026-12-31 03:00' FROM sports_blogs;`);
  expect(await count()).toBe(0);
  const signals = (await db.query("SELECT * FROM realtime.signals")).rows;
  expect(signals).toEqual([{ payload: {}, event: "changed", topic: `sports-guide-reads:${owner}`, private: true }]);
});
test("a bulk guide update sends one content-free private signal; an empty update sends none", async () => {
  await seed(); await db.exec("TRUNCATE realtime.signals; UPDATE sports_blogs SET updated_at='2026-12-31 04:00'; UPDATE sports_blogs SET body='' WHERE false;");
  expect((await db.query("SELECT * FROM realtime.signals")).rows).toEqual([{ payload: {}, event: "changed", topic: "sports-guide-badge", private: true }]);
});
test("deleted guides no longer count", async () => {
  await seed(); await db.exec("DELETE FROM sports_blogs WHERE id='00000000-0000-0000-0000-000000000011'");
  expect(await count()).toBe(0);
});
test("a user without the existing first-visit cutoff does not get historical unread alerts", async () => {
  await seed(); await db.exec(`UPDATE profiles SET sports_blogs_baseline_at=NULL WHERE id='${owner}'`);
  expect(await count()).toBe(0);
});