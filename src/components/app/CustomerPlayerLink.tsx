import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { Check, Loader2, Monitor } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { adminLinkManualPlayer } from '@/lib/customer-player-link.functions';
import { customerHasLinkedPlayer } from '@/lib/customer-player-link';
import { CUSTOMER_LIST_CHANGED } from '@/lib/customer-list-refresh';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
const key = 'customer-player-links';
export function CustomerPlayerLinkedBadge({ customerId, accounts }: { customerId: string; accounts?: readonly { id: string; login: string }[] }) {
  const { user, hasAny } = useAuth();
  const links = useQuery({ queryKey: [key, user?.id], enabled: !!user && hasAny(['admin', 'management', 'staff']), queryFn: async () => {
    const { data, error } = await supabase.rpc('admin_customer_player_links');
    if (error) throw error;
    return data;
  }, staleTime: 15_000, refetchInterval: 30_000 });
  if (!hasAny(['admin', 'management', 'staff']) || !customerHasLinkedPlayer(links.data ?? [], customerId, accounts)) return null;
  return <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-success" title="BM Player device linked" aria-label="BM Player device linked"><Check className="size-4" aria-hidden="true" />BM Player linked</span>;
}
export function ManualCustomerPlayerLinkButton({ customerId, name, accounts }: { customerId: string; name: string; accounts: readonly { id: string; login: string }[] }) {
  const { hasAny } = useAuth();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [accountId, setAccountId] = useState(accounts.length === 1 ? accounts[0]?.id ?? '' : '');
  const link = useServerFn(adminLinkManualPlayer);
  const queryClient = useQueryClient();
  const mutation = useMutation({ mutationFn: link, onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: [key] });
    window.dispatchEvent(new Event(CUSTOMER_LIST_CHANGED));
    toast.success('BM Player linked — saved login sent to the device');
    setOpen(false); setCode('');
  } });
  if (!hasAny(['admin', 'management', 'staff'])) return null;
  return <><Button variant="ghost" size="icon" title="Link BM Player" aria-label={`Link BM Player for ${name}`} onClick={() => { mutation.reset(); setCode(''); setAccountId(accounts.length === 1 ? accounts[0]?.id ?? '' : ''); setOpen(true); }}><Monitor className="size-4" /></Button>
    <Dialog open={open} onOpenChange={value => { if (!mutation.isPending) setOpen(value); }}><DialogContent><DialogHeader><DialogTitle>Link BM Player · {name}</DialogTitle></DialogHeader>
      <p className="text-sm text-muted-foreground">Ask the customer to open BM Player and give you the six-digit device code. Their saved app login will be sent to that device.</p>
      {!accounts.length ? <p role="alert" className="text-sm text-destructive">Save this customer’s app login and password first, then return here.</p> : <>
        <label className="space-y-1 text-sm">Saved app login<select aria-label="Saved app login" className="h-10 w-full rounded-md border border-input bg-background px-3" value={accountId} onChange={e => setAccountId(e.target.value)}><option value="">Choose login</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.login || 'No login details'}</option>)}</select></label>
        <label className="space-y-1 text-sm">BM Player device code<Input aria-label="BM Player device code" inputMode="numeric" autoComplete="off" placeholder="123 456" maxLength={7} value={code} onChange={e => setCode(e.target.value)} /></label>
      </>}
      {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
      <Button disabled={mutation.isPending || !accounts.some(a => a.id === accountId && a.login.trim()) || !/^\d{6}$/.test(code.replace(/\s/g, ''))} onClick={() => mutation.mutate({ data: { customerId, accountId, code } })}>{mutation.isPending && <Loader2 className="size-4 animate-spin" />}Link device and send login</Button>
    </DialogContent></Dialog></>;
}
