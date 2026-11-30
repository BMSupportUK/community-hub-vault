import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { numberedVpnConnections } from "../src/lib/vpn-connections";

const owner = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const credential = "33333333-3333-4333-8333-333333333333";
const a = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const b = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const c = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const d = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const foreign = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const account = "ffffffff-ffff-4fff-8fff-ffffffffffff";
const db = new PGlite();
beforeAll(async () => {
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TABLE profiles(id uuid PRIMARY KEY);
    CREATE TABLE player_devices(id uuid PRIMARY KEY,user_id uuid,credential_id uuid);
    CREATE TABLE vpn_accounts(id uuid PRIMARY KEY,user_id uuid,device_id uuid UNIQUE,enabled boolean DEFAULT false,
      server_id integer,server_name text,status text,status_detail text,created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now(),expire_at date);
    CREATE TABLE vpn_subscriptions(user_id uuid,credential_id uuid,active boolean,slots integer,source text,paid_until timestamptz);
    CREATE FUNCTION vpn_credential_expiry(uuid) RETURNS TABLE(owner_id uuid,expiry_at timestamptz) LANGUAGE sql AS $$ SELECT '${owner}'::uuid,now()+interval '100 days' $$;`);
  await db.exec(readFileSync(new URL("../drizzle/migrations/0419_numbered_vpn_connections.sql", import.meta.url), "utf8"));
  await db.exec(readFileSync(new URL("../drizzle/migrations/0420_enforce_vpn_device_assignment_allowance.sql", import.meta.url), "utf8"));
});
beforeEach(async () => {
  await db.exec(`BEGIN;
    INSERT INTO profiles VALUES('${owner}'),('${other}');
    INSERT INTO player_devices VALUES('${a}','${owner}','${credential}'),('${b}','${owner}','${credential}'),('${c}','${owner}','${credential}'),('${d}','${owner}','${credential}'),('${foreign}','${other}','${credential}');
    INSERT INTO vpn_subscriptions VALUES('${owner}','${credential}',true,2,'order',now()+interval '50 days');
    INSERT INTO vpn_accounts(id,user_id,device_id,enabled,expire_at) VALUES('${account}','${owner}','${a}',true,'2027-01-01');`);
});
afterEach(async () => { await db.exec("ROLLBACK"); });
afterAll(async () => { await db.close(); });
async function assign(target: string, number: number, source: string | null = null, user = owner) {
  const result = await db.query<{ result: { ok?: boolean; error?: string; connection_number?: number } }>(
    "SELECT assign_numbered_player_vpn($1::uuid,$2::uuid,$3::uuid,$4::integer) AS result", [user,target,source,number]);
  const row = result.rows[0];
  if (!row) throw new Error("Missing assignment result");
  return row.result;
}
test("Single has exactly one VPN assignment and moving it removes the old device", async () => {
  await db.exec("UPDATE vpn_subscriptions SET slots=1");
  expect((await assign(b,2)).error).toBe("That VPN connection is not in your paid allowance.");
  expect((await assign(b,1)).error).toBe("The VPN assignment changed. Refresh your devices and try again.");
  expect(await assign(b,1,a)).toEqual({ok:true,connection_number:1});
  const rows = await db.query("SELECT connection_number,device_id FROM vpn_connections WHERE device_id IS NOT NULL ORDER BY connection_number");
  expect(rows.rows).toEqual([{connection_number:1,device_id:b}]);
});
test("Single device labels exclude old surplus assignments", () => {
  expect(numberedVpnConnections(1,[
    {connection_number:1,device_id:a,account_id:account},
    {connection_number:2,device_id:b,account_id:null},
    {connection_number:3,device_id:c,account_id:null},
  ],[{id:a,name:"Phone"},{id:b,name:"Fire TV"},{id:c,name:"Android TV"}],[{id:account,enabled:false,status:"on"}])).toEqual([
    {number:1,deviceId:a,name:"Phone",status:"off"},
  ]);
});
test("Single cannot revive a second saved provider login on another device", async () => {
  await db.exec("UPDATE vpn_subscriptions SET slots=1");
  await expect(db.exec(`INSERT INTO vpn_accounts(id,user_id,device_id) VALUES('99999999-9999-4999-8999-999999999999','${owner}','${b}')`)).rejects.toThrow("All purchased VPN connections are assigned");
});
test("Multi Room assigns two paid numbered connections to separate linked devices, not three", async () => {
  expect(await assign(b,2)).toEqual({ok:true,connection_number:2});
  expect((await assign(c,3)).error).toBe("That VPN connection is not in your paid allowance.");
  const rows = await db.query("SELECT connection_number,device_id FROM vpn_connections ORDER BY connection_number");
  expect(rows.rows).toEqual([{connection_number:1,device_id:a},{connection_number:2,device_id:b}]);
});
test("Triple Room assigns three purchased connections, not four", async () => {
  await db.exec("UPDATE vpn_subscriptions SET slots=3");
  expect(await assign(b,2)).toEqual({ok:true,connection_number:2});
  expect(await assign(c,3)).toEqual({ok:true,connection_number:3});
  expect((await assign(d,4)).error).toBe("That VPN connection is not in your paid allowance.");
});
test("moving VPN connection 1 preserves its number, expiry and connection 2 assignment", async () => {
  await assign(b,2);
  expect(await assign(c,1,a)).toEqual({ok:true,connection_number:1});
  const rows = await db.query("SELECT connection_number,device_id FROM vpn_connections ORDER BY connection_number");
  expect(rows.rows).toEqual([{connection_number:1,device_id:c},{connection_number:2,device_id:b}]);
  const accounts = await db.query("SELECT enabled,expire_at::text FROM vpn_accounts WHERE id=$1",[account]);
  expect(accounts.rows).toEqual([{enabled:false,expire_at:"2027-01-01"}]);
});
test("unprovisioned connection 2 keeps its reservation and number after provider account creation", async () => {
  await assign(b,2);
  await db.exec(`INSERT INTO vpn_accounts(id,user_id,device_id) VALUES('99999999-9999-4999-8999-999999999999','${owner}','${b}')`);
  const row = await db.query("SELECT connection_number,account_id::text FROM vpn_connections WHERE device_id=$1",[b]);
  expect(row.rows).toEqual([{connection_number:2,account_id:"99999999-9999-4999-8999-999999999999"}]);
  expect(await assign(c,2,b)).toEqual({ok:true,connection_number:2});
});
test("foreign linked devices cannot receive or supply a VPN connection", async () => {
  expect((await assign(foreign,2)).error).toBe("That device is not linked to your account.");
  expect((await assign(b,1,foreign)).error).toBe("That source device is not linked to your account.");
});
test("a stale source cannot move a connection that another device already received", async () => {
  await assign(b,1,a);
  expect((await assign(c,1,a)).error).toBe("The VPN assignment changed. Refresh your devices and try again.");
});
test("one linked device cannot take two numbered connections", async () => {
  expect((await assign(a,2)).error).toBe("This device already has a VPN connection.");
});
test("expired paid allowance cannot assign even when the TV subscription continues", async () => {
  await db.exec("UPDATE vpn_subscriptions SET paid_until=now()-interval '1 second'");
  expect((await assign(b,2)).error).toBe("You do not have an active purchased VPN.");
});
test("anonymous and customer direct calls cannot bypass verified assignment actions", async () => {
  const result = await db.query("SELECT has_function_privilege('anon','assign_numbered_player_vpn(uuid,uuid,uuid,integer)','EXECUTE') AS anon,has_function_privilege('authenticated','assign_numbered_player_vpn(uuid,uuid,uuid,integer)','EXECUTE') AS customer");
  expect(result.rows).toEqual([{anon:false,customer:false}]);
});
test("connection labels include all three paid slots without inventing a fourth", () => {
  expect(numberedVpnConnections(3,[{connection_number:2,device_id:b,account_id:account}], [{id:b,name:"Bedroom"}], [{id:account,enabled:true,status:"on"}])).toEqual([
    {number:1,deviceId:null,name:null,status:"off"},
    {number:2,deviceId:b,name:"Bedroom",status:"on"},
    {number:3,deviceId:null,name:null,status:"off"},
  ]);
});