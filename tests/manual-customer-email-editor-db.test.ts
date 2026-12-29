import { beforeAll, afterAll, test, expect } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const db = new PGlite();
const contact = "00000000-0000-0000-0000-000000000001";
const order = "00000000-0000-0000-0000-000000000002";
beforeAll(async () => {
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth; CREATE SCHEMA private;
    CREATE TYPE public.app_role AS ENUM ('admin','management','staff');
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT ''${contact}''::uuid';
    CREATE FUNCTION public.has_any_role(uuid, public.app_role[]) RETURNS boolean LANGUAGE sql AS 'SELECT coalesce(current_setting(''test.role'',true)=ANY($2::text[]),false)';
    CREATE TABLE public.manual_name_customers(id uuid PRIMARY KEY,email text);
    CREATE TABLE private.orders(id uuid PRIMARY KEY,email_enc bytea);
    CREATE FUNCTION private.app_decrypt(bytea) RETURNS text LANGUAGE sql AS 'SELECT convert_from($1,''UTF8'')';
    CREATE FUNCTION public.app_encrypt(text) RETURNS bytea LANGUAGE sql AS 'SELECT convert_to($1,''UTF8'')';
    CREATE FUNCTION public.admin_customer_subscription_list() RETURNS jsonb LANGUAGE sql AS 'SELECT ''[{"userId":"${contact}","hasSiteAccount":false},{"userId":"${order}","hasSiteAccount":false},{"userId":"00000000-0000-0000-0000-000000000003","hasSiteAccount":true}]''::jsonb';
    INSERT INTO public.manual_name_customers VALUES('${contact}',NULL);
    INSERT INTO private.orders VALUES('${order}',NULL);
    SELECT set_config('test.role','admin',false);`);
  await db.exec(readFileSync(new URL("../drizzle/migrations/0444_manual_customer_email_editor.sql", import.meta.url), "utf8"));
});
afterAll(() => db.close());

test("admin saves and reads an email on a manual contact", async () => {
  await db.query("SELECT admin_set_manual_customer_email($1,$2)", [contact, " Customer@Example.com "]);
  expect((await db.query<{ email: string }>("SELECT admin_manual_customer_email($1) email", [contact])).rows[0]?.email).toBe("customer@example.com");
});
test("management saves the encrypted email for an order-backed manual customer", async () => {
  await db.exec("SELECT set_config('test.role','management',false)");
  await db.query("SELECT admin_set_manual_customer_email($1,$2)", [order, "order@example.com"]);
  expect((await db.query<{ email: string }>("SELECT admin_manual_customer_email($1) email", [order])).rows[0]?.email).toBe("order@example.com");
});
test("staff cannot read or change manual customer emails", async () => {
  await db.exec("SELECT set_config('test.role','staff',false)");
  await expect(db.query("SELECT admin_manual_customer_email($1)", [contact])).rejects.toThrow("Forbidden");
  await expect(db.query("SELECT admin_set_manual_customer_email($1,$2)", [contact, "other@example.com"])).rejects.toThrow("Forbidden");
});
test("unknown customers, website accounts and malformed addresses cannot be saved", async () => {
  await db.exec("SELECT set_config('test.role','admin',false)");
  for (const id of ["00000000-0000-0000-0000-000000000003", "00000000-0000-0000-0000-000000000004"]) {
    await expect(db.query("SELECT admin_set_manual_customer_email($1,$2)", [id, "other@example.com"])).rejects.toThrow("Manual customer not found");
  }
  for (const email of ["not-an-email", "customer@example.com extra"]) {
    await expect(db.query("SELECT admin_set_manual_customer_email($1,$2)", [contact, email])).rejects.toThrow("valid email");
  }
  expect((await db.query<{ email: string }>("SELECT admin_manual_customer_email($1) email", [contact])).rows[0]?.email).toBe("customer@example.com");
});