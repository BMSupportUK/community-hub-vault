import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { normaliseLinkCode } from '@/lib/player-link';
import { requireManualPlayerCustomer, issueManualPlayerInstallPin } from '@/lib/manual-player-install.server';
export const createManualPlayerInstallPin = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ customerId: z.string().uuid(), platform: z.enum(['android', 'windows', 'mac']) }).parse(data))
  .handler(async ({ data, context }) => {
    await requireManualPlayerCustomer(context.supabase, data.customerId);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    return issueManualPlayerInstallPin(supabaseAdmin, context.userId, data.platform);
  });
export const adminLinkManualPlayer = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ customerId: z.string().uuid(), accountId: z.string().uuid(), code: z.string().regex(/^\s*\d{3}\s*\d{3}\s*$/, 'Enter the six-digit code shown in BM Player') }).parse(data))
  .handler(async ({ data, context }) => {
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normaliseLinkCode(data.code))))].map(b => b.toString(16).padStart(2, '0')).join('');
    const { data: number, error } = await context.supabase.rpc('admin_link_manual_player', { p_customer: data.customerId, p_account: data.accountId, p_code_hash: hash });
    if (error) throw new Error(error.message);
    return { number };
  });
