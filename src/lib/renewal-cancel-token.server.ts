import { z } from 'zod';

const payloadSchema = z.object({ orderId: z.string().uuid(), expires: z.number().int().positive(), purpose: z.literal('renewal-cancel') });
function encode(value: Uint8Array) {
  return btoa(String.fromCharCode(...value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decode(value: string) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
}
async function key(secret: string) {
  if (!secret) throw new Error('Email cancellation is not configured');
  return crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function signRenewalCancel(orderId: string, secret: string, now = Date.now()) {
  const payload = payloadSchema.parse({ orderId, expires: now + 14 * 24 * 60 * 60 * 1000, purpose: 'renewal-cancel' });
  const body = encode(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign('HMAC', await key(secret), new TextEncoder().encode(body));
  return `${body}.${encode(new Uint8Array(signature))}`;
}
export async function verifyRenewalCancel(token: string, secret: string, now = Date.now()) {
  try {
    if (!secret || token.length > 1024) return null;
    const parts = token.split('.');
    const body = parts[0], signature = parts[1];
    if (parts.length !== 2 || !body || !signature) return null;
    if (!await crypto.subtle.verify('HMAC', await key(secret), decode(signature), new TextEncoder().encode(body))) return null;
    const payload = payloadSchema.parse(JSON.parse(new TextDecoder().decode(decode(body))));
    return payload.expires > now ? payload.orderId : null;
  } catch { return null; }
}

/** Only used by the fixed renewal reminder send, never by an arbitrary public request. */
export async function renewalCancelUrl(orderRef: unknown, recipient: string, secret: string) {
  const ref = z.string().regex(/^MANUAL-\d+$/).parse(orderRef);
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order, error } = await supabaseAdmin.from('orders').select('id,email,user_id').eq('order_ref', ref).maybeSingle();
  if (error) throw error;
  if (!order?.id) throw new Error('Manual renewal order not found');
  const { data: link, error: linkError } = await supabaseAdmin.from('order_checkout_links').select('renewal_customer_id').eq('order_id', order.id).maybeSingle();
  if (linkError) throw linkError;
  const { resolveManualOrderRecipient } = await import('./manual-order-recipient.server');
  const saved = await resolveManualOrderRecipient(supabaseAdmin, { id: order.id, email: order.email, user_id: order.user_id }, link?.renewal_customer_id ?? null);
  if (!saved || saved.toLowerCase() !== recipient.trim().toLowerCase()) throw new Error('Reminder recipient does not match the saved customer');
  const { data: eligibility, error: eligibilityError } = await supabaseAdmin.rpc('confirm_manual_renewal_cancel', { p_order_id: order.id, p_confirm: false });
  if (eligibilityError) throw eligibilityError;
  const state = z.object({ state: z.string() }).parse(eligibility).state;
  if (state === 'unavailable' || state === 'cancelled') throw new Error('This order is no longer awaiting renewal');
  return `https://bmsupport.uk/renewal-cancel/${await signRenewalCancel(order.id, secret)}`;
}