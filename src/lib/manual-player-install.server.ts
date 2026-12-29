import { issueDesktopInstallPin } from './desktop-player-install.server';
import type { InstallPinPlatform } from './desktop-player-install';

/** The caller-bound RPC checks staff roles and returns the current manual/customer list. */
export async function requireManualPlayerCustomer(caller: any, customerId: string) {
  const { data, error } = await caller.rpc('admin_customer_subscription_list');
  if (error) throw new Error(error.message);
  if (!Array.isArray(data) || !data.some(c => c?.userId === customerId && c.hasSiteAccount === false)) {
    throw new Error('This customer is no longer a manual customer. Refresh the list.');
  }
}

/** PIN authorizes installation only, never a login. Keep other customers' issued PINs valid. */
export async function issueManualPlayerInstallPin(db: any, staffId: string, platform: InstallPinPlatform) {
  return issueDesktopInstallPin(db, staffId, platform, Date.now(), false);
}