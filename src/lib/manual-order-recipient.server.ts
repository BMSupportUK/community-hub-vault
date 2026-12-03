import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

/** Caller must authorize admin/management before using a privileged client. */
export async function resolveManualOrderRecipient(
  client: SupabaseClient<Database>,
  order: { id: string; email: string | null; user_id: string | null },
  customerId: string | null,
): Promise<string | null> {
  if (order.email?.trim()) return order.email.trim();
  const target = customerId ?? order.id;
  const { data: customer, error } = await client.from('manual_name_customers')
    .select('email').eq('id', target).maybeSingle();
  if (error) throw error;
  if (customer?.email?.trim()) return customer.email.trim();
  // Older manual customers are anchored to their original order, not a contact row.
  if (target !== order.id) {
    const { data: original, error: originalError } = await client.from('orders')
      .select('email').eq('id', target).maybeSingle();
    if (originalError) throw originalError;
    if (original?.email?.trim()) return original.email.trim();
  }
  // Manual orders carry the creating admin's user_id, so the account email is only a last resort.
  if (order.user_id) {
    const { data, error } = await client.auth.admin.getUserById(order.user_id);
    if (error) throw error;
    if (data.user?.email?.trim()) return data.user.email.trim();
  }
  return null;
}