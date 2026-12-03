import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { verifyRenewalCancel } from '@/lib/renewal-cancel-token.server';

const input = z.object({ token: z.string().min(1).max(1024), confirm: z.literal(true).optional() });
async function handle(request: Request, confirm: boolean) {
  const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
  if (confirm && request.headers.get('origin') !== new URL(request.url).origin) return Response.json({ state: 'unavailable' }, { status: 403, headers });
  let data;
  try { data = input.parse(confirm ? await request.json() : { token: new URL(request.url).searchParams.get('token') }); }
  catch { return Response.json({ state: 'unavailable' }, { status: 400, headers }); }
  if (confirm && data.confirm !== true) return Response.json({ state: 'unavailable' }, { status: 400, headers });
  const orderId = await verifyRenewalCancel(data.token, process.env['LOVABLE_API_KEY'] ?? '');
  if (!orderId) return Response.json({ state: 'unavailable' }, { status: 404, headers });
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: result, error } = await supabaseAdmin.rpc('confirm_manual_renewal_cancel', { p_order_id: orderId, p_confirm: confirm });
  if (error) return Response.json({ state: 'error' }, { status: 500, headers });
  return Response.json(result, { headers });
}
export const Route = createFileRoute('/api/public/renewal-cancel')({
  server: { handlers: { GET: ({ request }) => handle(request, false), POST: ({ request }) => handle(request, true) } },
});