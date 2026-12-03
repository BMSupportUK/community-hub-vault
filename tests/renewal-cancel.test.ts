import { afterAll, beforeAll, expect, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { signRenewalCancel, verifyRenewalCancel } from '../src/lib/renewal-cancel-token.server';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const db = new PGlite();
beforeAll(async () => {
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA private;
    CREATE TABLE private.orders(id uuid PRIMARY KEY,order_ref text,customer_type text,status text,paid_at timestamptz,completed_at timestamptz);
    CREATE TABLE public.order_checkout_links(order_id uuid PRIMARY KEY,payment_lock_until timestamptz);
    CREATE TABLE public.order_payments(order_id uuid,status text);
    CREATE TABLE public.order_invoices(order_id uuid,status text);
    INSERT INTO private.orders VALUES('${id(1)}','MANUAL-595281','manual','pending',NULL,NULL),('${id(2)}','MANUAL-272388','manual','pending',NULL,NULL);
    INSERT INTO order_checkout_links VALUES('${id(1)}',NULL),('${id(2)}',NULL);`);
  await db.exec(readFileSync(new URL('../drizzle/migrations/0427_manual_renewal_cancel_confirmation.sql', import.meta.url), 'utf8'));
});
afterAll(() => db.close());
async function decide(confirm: boolean, orderId = id(1)) {
  return (await db.query<{ result: { state: string } }>('SELECT confirm_manual_renewal_cancel($1,$2) result', [orderId, confirm])).rows[0]?.result.state;
}
test('opening an email link does not cancel a pending order', async () => {
  expect(await decide(false)).toBe('ready');
  expect((await db.query<{status:string}>('SELECT status FROM private.orders WHERE id=$1',[id(1)])).rows[0]?.status).toBe('pending');
});
test('confirmation cancels exactly the linked pending manual order and repeats safely', async () => {
  expect(await decide(true)).toBe('cancelled');
  expect(await decide(true)).toBe('cancelled');
  expect((await db.query<{status:string}>('SELECT status FROM private.orders WHERE id=$1',[id(2)])).rows[0]?.status).toBe('pending');
});
test('paid, completed and processing orders cannot be cancelled', async () => {
  for (const [status, paid, completed] of [['pending',true,false],['paid',false,false],['completed',false,true],['processing',false,false]] as const) {
    await db.query('UPDATE private.orders SET status=$1,paid_at=$2,completed_at=$3 WHERE id=$4',[status,paid?'2026-12-03T12:00:00Z':null,completed?'2026-12-03T12:00:00Z':null,id(2)]);
    expect(await decide(true,id(2))).toBe('unavailable');
    expect((await db.query<{status:string}>('SELECT status FROM private.orders WHERE id=$1',[id(2)])).rows[0]?.status).toBe(status);
  }
  await db.query("UPDATE private.orders SET status='pending',paid_at=NULL,completed_at=NULL WHERE id=$1",[id(2)]);
});
test('bank verification and settled payments are protected', async () => {
  for (const status of ['awaiting_verification','paid','completed','succeeded']) {
    await db.query('INSERT INTO order_payments VALUES($1,$2)',[id(2),status]);
    expect(await decide(true,id(2))).toBe('payment_check');
    await db.query('DELETE FROM order_payments WHERE order_id=$1',[id(2)]);
  }
});
test('active payment lock and live invoice block cancellation', async () => {
  await db.query("UPDATE order_checkout_links SET payment_lock_until=now()+interval '90 seconds' WHERE order_id=$1",[id(2)]);
  expect(await decide(true,id(2))).toBe('payment_check');
  await db.query('UPDATE order_checkout_links SET payment_lock_until=NULL WHERE order_id=$1',[id(2)]);
  await db.query("INSERT INTO order_invoices VALUES($1,'UNPAID')",[id(2)]);
  expect(await decide(true,id(2))).toBe('payment_check');
});
test('ordinary customer cannot call cancellation directly', async () => {
  expect((await db.query<{allowed:boolean}>("SELECT has_function_privilege('authenticated','public.confirm_manual_renewal_cancel(uuid,boolean)','execute') allowed")).rows[0]?.allowed).toBe(false);
});
test('signed link is bound to exactly one order and rejects tampering or another signing key', async () => {
  const token = await signRenewalCancel(id(1),'test-secret',1000);
  expect(await verifyRenewalCancel(token,'test-secret',1001)).toBe(id(1));
  expect(await verifyRenewalCancel(token,'wrong-secret',1001)).toBeNull();
  expect(await verifyRenewalCancel(`x${token}`,'test-secret',1001)).toBeNull();
});
test('expired links cannot cancel an order', async () => {
  const token = await signRenewalCancel(id(1),'test-secret',1000);
  expect(await verifyRenewalCancel(token,'test-secret',1000+14*24*60*60*1000)).toBeNull();
});