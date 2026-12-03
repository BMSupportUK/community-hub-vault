import { expect, test } from 'bun:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../src/integrations/supabase/types';
import { resolveManualOrderRecipient } from '../src/lib/manual-order-recipient.server';

function clientFor(rows: Record<string, Record<string, string>>, fail = false) {
  const reads: string[] = [];
  const client = {
    from: (table: string) => ({ select: () => ({ eq: (_key: string, id: string) => ({
      maybeSingle: async () => {
        reads.push(`${table}:${id}`);
        return { data: rows[table]?.[id] ? { email: rows[table]?.[id] } : null, error: fail ? new Error('Read failed') : null };
      },
    }) }) }),
    auth: { admin: { getUserById: async () => ({ data: { user: { email: 'site@example.com' } }, error: null }) } },
  } as unknown as SupabaseClient<Database>;
  return { client, reads };
}

test('MANUAL-595281 uses its linked saved manual email when the order email is empty', async () => {
  const { client } = clientFor({ manual_name_customers: { alex: 'alexshimmin2@gmail.com' } });
  expect(await resolveManualOrderRecipient(client, { id: 'MANUAL-595281', email: null, user_id: null }, 'alex')).toBe('alexshimmin2@gmail.com');
});
test('MANUAL-272388 uses its linked saved manual email when the order email is empty', async () => {
  const { client } = clientFor({ manual_name_customers: { jez: 'jeztmartin.jm@gmail.com' } });
  expect(await resolveManualOrderRecipient(client, { id: 'MANUAL-272388', email: '', user_id: null }, 'jez')).toBe('jeztmartin.jm@gmail.com');
});
test('explicit order email takes priority without looking up another customer', async () => {
  const { client, reads } = clientFor({});
  expect(await resolveManualOrderRecipient(client, { id: 'order', email: 'order@example.com', user_id: null }, 'other')).toBe('order@example.com');
  expect(reads).toEqual([]);
});
test('legacy customer contact comes from its explicitly linked original order', async () => {
  const { client } = clientFor({ orders: { original: 'legacy@example.com' } });
  expect(await resolveManualOrderRecipient(client, { id: 'renewal', email: null, user_id: null }, 'original')).toBe('legacy@example.com');
});
test('read failures are not misreported as missing customer emails', async () => {
  const { client } = clientFor({}, true);
  await expect(resolveManualOrderRecipient(client, { id: 'order', email: null, user_id: null }, null)).rejects.toThrow('Read failed');
});
test('returns no email only when every applicable saved source is empty', async () => {
  const { client } = clientFor({});
  expect(await resolveManualOrderRecipient(client, { id: 'order', email: null, user_id: null }, null)).toBeNull();
});test('saved manual customer email beats the creating admin account email', async () => {
  const { client } = clientFor({ manual_name_customers: { bjc: 'barryjohncasey@gmail.com' } });
  expect(await resolveManualOrderRecipient(client, { id: 'MANUAL-603075', email: null, user_id: 'admin' }, 'bjc')).toBe('barryjohncasey@gmail.com');
});
