import { expect, test } from 'bun:test';
import { requireManualPlayerCustomer } from '../src/lib/manual-player-install.server';

test('installation PIN issuance requires an authorized manual customer', async () => {
  const caller = { rpc: async (name: string) => {
    expect(name).toBe('admin_customer_subscription_list');
    return { data: [{ userId: 'manual', hasSiteAccount: false }, { userId: 'member', hasSiteAccount: true }], error: null };
  } };
  await requireManualPlayerCustomer(caller, 'manual');
  await expect(requireManualPlayerCustomer(caller, 'member')).rejects.toThrow('no longer a manual customer');
  await expect(requireManualPlayerCustomer(caller, 'missing')).rejects.toThrow('no longer a manual customer');
});
test('a forbidden or failed staff list never permits installation PIN issuance', async () => {
  await expect(requireManualPlayerCustomer({ rpc: async () => ({ data: null, error: { message: 'Forbidden' } }) }, 'manual')).rejects.toThrow('Forbidden');
  await expect(requireManualPlayerCustomer({ rpc: async () => ({ data: null, error: null }) }, 'manual')).rejects.toThrow('no longer a manual customer');
});