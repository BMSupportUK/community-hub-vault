import { describe, expect, test } from "bun:test";
import { securityGateAccess } from "../src/lib/security-gate-access";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

describe("security gate access", () => {
  test("staff can open requests and chat but cannot decide membership", () => {
    expect(securityGateAccess(["staff"])).toEqual({ chat: true, decide: false });
  });
  test("moderators can chat but cannot decide membership", () => {
    expect(securityGateAccess(["moderator"])).toEqual({ chat: true, decide: false });
  });
  test("admin and management can chat and decide membership", () => {
    for (const role of ["admin", "management"]) {
      expect(securityGateAccess([role])).toEqual({ chat: true, decide: true });
    }
  });
  test("members and signed-out users cannot access staff requests", () => {
    expect(securityGateAccess(["member"])).toEqual({ chat: false, decide: false });
    expect(securityGateAccess([])).toEqual({ chat: false, decide: false });
  });
});

test("gate policies allow staff reading/replies but only admin/management decisions", async () => {
  const db = new PGlite();
  const applicant = "11111111-1111-4111-8111-111111111111";
  const staff = "22222222-2222-4222-8222-222222222222";
  try {
    await db.exec(`
      CREATE ROLE authenticated; CREATE SCHEMA auth; CREATE SCHEMA private;
      CREATE TYPE public.app_role AS ENUM ('admin','management','staff','moderator','member');
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT current_setting('test.uid')::uuid $$;
      CREATE FUNCTION public.has_any_role(uuid, public.app_role[]) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.role') = ANY($2::text[]) $$;
      CREATE TABLE public.gate_applications(id int, user_id uuid, status text);
      CREATE TABLE private.gate_messages(application_id int, sender_id uuid, content text);
      ALTER TABLE public.gate_applications ENABLE ROW LEVEL SECURITY;
      ALTER TABLE private.gate_messages ENABLE ROW LEVEL SECURITY;
      CREATE POLICY "gate app read own or staff" ON public.gate_applications FOR SELECT TO authenticated USING (false);
      CREATE POLICY "gate app update staff" ON public.gate_applications FOR UPDATE TO authenticated USING (false);
      CREATE POLICY "gate msg read participants" ON private.gate_messages FOR SELECT TO authenticated USING (false);
      CREATE POLICY "gate msg insert participants" ON private.gate_messages FOR INSERT TO authenticated WITH CHECK (false);
      GRANT USAGE ON SCHEMA auth,private TO authenticated;
      GRANT SELECT,UPDATE ON public.gate_applications TO authenticated;
      GRANT SELECT,INSERT ON private.gate_messages TO authenticated;
      INSERT INTO public.gate_applications VALUES (1,'${applicant}','pending');
    `);
    const migration = readFileSync(new URL("../drizzle/migrations/0432_security_gate_staff_chat_access.sql", import.meta.url), "utf8");
    await db.exec(migration.split("DO $migration$")[0]!);
    await db.exec(`SET ROLE authenticated; SET test.uid='${staff}';`);
    for (const role of ["staff", "moderator"]) {
      await db.exec(`SET test.role='${role}';`);
      expect((await db.query("SELECT * FROM public.gate_applications")).rows).toHaveLength(1);
      await db.query("INSERT INTO private.gate_messages VALUES (1,$1,'Reply')", [staff]);
      expect((await db.query("UPDATE public.gate_applications SET status='approved' RETURNING id")).rows).toHaveLength(0);
    }
    expect((await db.query("SELECT * FROM private.gate_messages")).rows).toHaveLength(2);
    for (const role of ["admin", "management"]) {
      await db.exec(`SET test.role='${role}';`);
      expect((await db.query("UPDATE public.gate_applications SET status='approved' RETURNING id")).rows).toHaveLength(1);
    }
    await db.exec("SET test.role='member';");
    expect((await db.query("SELECT * FROM public.gate_applications")).rows).toHaveLength(0);
    await expect(db.query("INSERT INTO private.gate_messages VALUES (1,$1,'Unrelated')", [staff])).rejects.toThrow(/row-level security/);
  } finally { await db.close(); }
});