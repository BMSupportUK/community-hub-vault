import { test } from "node:test";
import { strict as assert } from "node:assert";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

test("gate screenshots are restricted to the applicant and access reviewers", async () => {
  const db = new PGlite();
  const applicant = "11111111-1111-4111-8111-111111111111";
  const stranger = "22222222-2222-4222-8222-222222222222";
  const application = "33333333-3333-4333-8333-333333333333";
  const path = `${application}/${applicant}/44444444-4444-4444-8444-444444444444.png`;
  try {
    await db.exec(`
      CREATE ROLE authenticated;
      CREATE SCHEMA auth; CREATE SCHEMA storage;
      CREATE TYPE public.app_role AS ENUM ('admin','management','moderator','staff','member');
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT current_setting('test.uid')::uuid $$;
      CREATE FUNCTION storage.foldername(text) RETURNS text[] LANGUAGE sql AS $$ SELECT string_to_array($1, '/') $$;
      CREATE FUNCTION public.has_any_role(uuid, public.app_role[]) RETURNS boolean LANGUAGE sql AS $$
        SELECT current_setting('test.app_role') = ANY($2::text[]) $$;
      CREATE TABLE public.gate_applications(id uuid, user_id uuid, status text);
      CREATE TABLE public.gate_messages(application_id uuid, content text);
      CREATE TABLE storage.objects(bucket_id text, name text);
      ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
      GRANT USAGE ON SCHEMA auth, storage TO authenticated;
      GRANT SELECT ON public.gate_applications, public.gate_messages TO authenticated;
      GRANT SELECT,INSERT,DELETE ON storage.objects TO authenticated;
      INSERT INTO public.gate_applications VALUES ('${application}','${applicant}','pending');
    `);
    await db.exec(readFileSync(new URL("../drizzle/migrations/0415_private_gate_screenshots.sql", import.meta.url), "utf8"));
    await db.exec(`SET ROLE authenticated; SET test.uid='${applicant}'; SET test.app_role='member';`);
    await db.query("INSERT INTO storage.objects VALUES ('gate-screenshots',$1)", [path]);
    assert.equal((await db.query("SELECT * FROM storage.objects")).rows.length, 1);
    await db.exec(`SET test.uid='${stranger}'`);
    assert.equal((await db.query("SELECT * FROM storage.objects")).rows.length, 0);
    await assert.rejects(db.query("INSERT INTO storage.objects VALUES ('gate-screenshots',$1)", [path]), /row-level security/);
    for (const role of ["admin", "management", "moderator"]) {
      await db.exec(`SET test.app_role='${role}'`);
      assert.equal((await db.query("SELECT * FROM storage.objects")).rows.length, 1, role);
    }
    await db.exec("SET test.app_role='staff'");
    assert.equal((await db.query("SELECT * FROM storage.objects")).rows.length, 0);
    await db.exec(`RESET ROLE; UPDATE public.gate_applications SET status='denied'; SET ROLE authenticated; SET test.uid='${applicant}'; SET test.app_role='member';`);
    await assert.rejects(db.query("INSERT INTO storage.objects VALUES ('gate-screenshots',$1)", [path]), /row-level security/);
  } finally { await db.close(); }
});