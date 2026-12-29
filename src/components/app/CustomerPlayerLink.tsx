import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { Check, Loader2, Monitor } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { adminLinkManualPlayer, createManualPlayerInstallPin } from '@/lib/customer-player-link.functions';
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
  const [platform, setPlatform] = useState<'android' | 'windows' | 'mac'>('android');
  const pinFn = useServerFn(createManualPlayerInstallPin);
  const pinMutation = useMutation({ mutationFn: pinFn });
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
  return <><Button variant="ghost" size="icon" title="Link BM Player" aria-label={`Link BM Player for ${name}`} onClick={() => { mutation.reset(); pinMutation.reset(); setPlatform('android'); setCode(''); setAccountId(accounts.length === 1 ? accounts[0]?.id ?? '' : ''); setOpen(true); }}><Monitor className="size-4" /></Button>
    <Dialog open={open} onOpenChange={value => { if (!mutation.isPending && !pinMutation.isPending) setOpen(value); }}><DialogContent><DialogHeader><DialogTitle>Link BM Player · {name}</DialogTitle></DialogHeader>
      <section className="space-y-3 rounded-lg border border-border p-3" aria-label="Installation PIN">
        <h3 className="font-semibold">1. Give the customer an installation PIN</h3>
        <label className="space-y-1 text-sm">Device type<select aria-label="Device type" disabled={pinMutation.isPending} className="h-10 w-full rounded-md border border-input bg-background px-3" value={platform} onChange={e => { setPlatform(e.target.value as typeof platform); pinMutation.reset(); }}><option value="android">Android / Amazon Fire TV</option><option value="windows">Windows</option><option value="mac">Mac</option></select></label>
        <Button variant="outline" disabled={pinMutation.isPending} onClick={() => pinMutation.mutate({ data: { customerId, platform } })}>{pinMutation.isPending && <Loader2 className="size-4 animate-spin" />}{pinMutation.data ? 'Make a new installation PIN' : 'Make installation PIN'}</Button>
        {pinMutation.data && <><p aria-label="Installation PIN number" className="text-2xl font-bold tracking-widest">{pinMutation.data.pin.slice(0, 3)} {pinMutation.data.pin.slice(3)}</p><p className="text-sm text-muted-foreground">Valid for 24 hours. Give this PIN to the customer to enter {platform === 'windows' ? 'in the BM Player installer' : 'when BM Player first opens'}. It does not link the Device or send a login.</p></>}
        {pinMutation.error && <p role="alert" className="text-sm text-destructive">{pinMutation.error.message}</p>}
      </section>
      <h3 className="font-semibold">2. Enter the code from the customer’s screen</h3>
      <p className="text-sm text-muted-foreground">After the installation PIN is accepted, ask the customer for the six-digit Device code shown in BM Player. Enter that code below to send their saved app login to the Device.</p>
      <label className="space-y-1 text-sm">BM Player device code<Input aria-label="BM Player device code" inputMode="numeric" autoComplete="off" placeholder="123 456" maxLength={7} value={code} onChange={e => setCode(e.target.value)} /></label>
      {!accounts.length ? <p role="alert" className="text-sm text-destructive">You can enter the Device code above. Save this customer’s app login and password before linking and sending it.</p> : <>
        <label className="space-y-1 text-sm">Saved app login<select aria-label="Saved app login" className="h-10 w-full rounded-md border border-input bg-background px-3" value={accountId} onChange={e => setAccountId(e.target.value)}><option value="">Choose login</option>{accounts.map(a => <option key={a.id} value={a.id}>{a.login || 'No login details'}</option>)}</select></label>
      </>}
      {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
      <Button disabled={mutation.isPending || !accounts.some(a => a.id === accountId && a.login.trim()) || !/^\d{6}$/.test(code.replace(/\s/g, ''))} onClick={() => mutation.mutate({ data: { customerId, accountId, code } })}>{mutation.isPending && <Loader2 className="size-4 animate-spin" />}Link device and send login</Button>
    </DialogContent></Dialog></>;
}
