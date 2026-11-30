import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useAccountProfiles } from "./AccountProfiles";
import { devicesForPlayerLogin, manualPlayerLogin, selectedPlayerLogin, type SavedPlayerLogin } from "./player-login-selection";
import { usePlayerDevices, type PlayerDevice } from "@/hooks/use-player-devices";
import { useCustomerNumber, useLoginPlayerNumbers } from "@/components/app/CustomerNumber";
import { useServerFn } from "@tanstack/react-start";
import { Laptop, Loader2, Send, Shield, Smartphone, Trash2, Tv } from "lucide-react";
import { deviceGroupKey, groupDevicesByType } from "@/lib/device-groups";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { vpnShopDevices, vpnShopMove } from "@/lib/vpn-shop.functions";
import { notMePlayerDevice, requestPlayerHomeMove, sendLoginToDevice, sendLoginWithCode } from "@/lib/player.functions";

const platformLabel: Record<string, string> = { android: "Android TV", firetv: "Fire TV", phone: "Android phone", windows: "Windows PC", mac: "Mac", web: "iPhone / iPad browser" };

// Readable device name: fall back to the device type when the stored name is a model code or blank.
function readableName(d: PlayerDevice) {
  const kind = platformLabel[d.platform] ?? "BM Player device";
  const n = (d.name ?? "").trim();
  if (!n || /^[A-Z0-9_-]{2,}$/.test(n) || /^[0-9a-f-]{12,}$/i.test(n) || n.toLowerCase() === d.platform) return kind;
  return n;
}
const ROOM_IDEAS = ["Living room", "Bedroom", "Kitchen", "Kids' room", "Office", "Phone"];
const isOn = (d: PlayerDevice) => Date.now() - new Date(d.last_seen_at).getTime() < 3 * 60_000;

export function PlayerDeviceLinkSection() {
  const { userId, activeProfile, loaded } = useAccountProfiles();
  return <ProfileDeviceLinkSection key={`${userId}:${activeProfile?.id ?? "none"}`} profileId={activeProfile?.id ?? null} profileLoaded={loaded} />;
}

function ProfileDeviceLinkSection({ profileId, profileLoaded }: { profileId: string | null; profileLoaded: boolean }) {
  const sendCode = useServerFn(sendLoginWithCode);
  const sendDevice = useServerFn(sendLoginToDevice);
  const notMeFn = useServerFn(notMePlayerDevice);
  const moveFn = useServerFn(requestPlayerHomeMove);
  const { devices, reload } = usePlayerDevices();
  const { user } = useAuth();
  const ownerId = user?.id;
  const getVpnDevices = useServerFn(vpnShopDevices);
  const moveVpn = useServerFn(vpnShopMove);
  const { data: vpn, refetch: reloadVpn, isError: vpnFailed } = useQuery({
    queryKey: ["linked-vpn-devices", ownerId, profileId],
    enabled: Boolean(ownerId) && profileLoaded,
    queryFn: () => getVpnDevices(),
    refetchInterval: 15000,
    gcTime: 0,
  });
  const [vpnTarget, setVpnTarget] = useState<PlayerDevice | null>(null);
  const [vpnBusy, setVpnBusy] = useState(false);
  const vpnHolders = vpn?.devices.filter(d => d.assigned) ?? [];
  async function transferVpn(connectionNumber: number, source?: string | null) {
    if (!vpnTarget) return;
    setVpnBusy(true);
    try {
      const result = await moveVpn({ data: { deviceId: vpnTarget.id, action: "switch", connectionNumber, ...(source ? { sourceDeviceId: source } : {}) } });
      if ("error" in result) throw new Error(result.error);
      await reloadVpn();
      toast.success(`VPN connection ${connectionNumber} assigned to ${readableName(vpnTarget)}. Switch it on in that BM Player.`);
      setVpnTarget(null);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't switch the VPN."); }
    finally { setVpnBusy(false); }
  }
  const customerNumber = useCustomerNumber(ownerId);
  const loginNumbers = useLoginPlayerNumbers(ownerId);
  const { data: accounts = [], isPending: loadingAccounts, isError: accountsFailed, refetch } = useQuery({
    queryKey: ["player-saved-logins", ownerId, profileId],
    enabled: Boolean(ownerId) && profileLoaded,
    queryFn: async () => {
      if (!ownerId) return [];
      const { data, error } = await supabase.rpc("player_owner_saved_logins");
      if (error) throw error;
      return ((data ?? []) as SavedPlayerLogin[]).filter((account) => account.id === profileId);
    },
    gcTime: 0,
  });
  const selectedId = profileId;
  const activeAccount = accounts.find((account) => account.id === selectedId);
  const activeNumber = activeAccount ? loginNumbers.find((row) => row.credential_id === activeAccount.id)?.number ?? (activeAccount.account_number === 1 ? customerNumber : null) : !profileId ? customerNumber : null;
  const visibleDevices = activeAccount ? devicesForPlayerLogin(devices, activeAccount) : [];
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [target, setTarget] = useState<PlayerDevice | null>(null);
  const [roomEdit, setRoomEdit] = useState<{ id: string; value: string } | null>(null);
  const isRooms = Boolean(activeAccount && /multi|triple/i.test(activeAccount.account_type ?? ""));
  async function saveRoom(d: PlayerDevice, value: string) {
    const { error } = await supabase.rpc("set_player_device_room", { _device_id: d.id, _room: value });
    if (error) { toast.error(error.message); return; }
    toast.success(value.trim() ? `${readableName(d)} is now in the ${value.trim()}` : "Room removed");
    setRoomEdit(null); void reload();
  }
  const [manual, setManual] = useState({ username: "", password: "" });
  // Nothing saved on the account: let the subscriber type their login in instead.
  const typeItIn = !loadingAccounts && !accountsFailed && accounts.length === 0;
  const login = typeItIn ? manualPlayerLogin(manual.username, manual.password) : selectedPlayerLogin(accounts, selectedId);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    if (!target && !/^\d{6}$/.test(code)) { setError("Enter the 6-digit code shown on your screen."); return; }
    if (!login) { setError(typeItIn ? "Enter your app login and password." : "Your selected profile has no saved app login available."); return; }
    setBusy(true);
    try {
      const r = target ? await sendDevice({ data: { deviceId: target.id, ...login } }) : await sendCode({ data: { code, ...login } });
      if (r?.held) toast.info("This login is already on 3 boxes. BM Support will approve the new box shortly.");
      else toast.success("Sent! Your app will sign in within a few seconds.");
      setCode(""); setTarget(null); setManual({ username: "", password: "" }); void reload();
    } catch (err) { setError(err instanceof Error ? err.message : "Please try again."); }
    finally { setBusy(false); }
  }

  // Device Send goes straight to that device with the ticked login (or the only login).
  async function sendToDevice(d: PlayerDevice) {
    setError("");
    const usable = accounts.filter((a) => a.app_login_name && a.password);
    const pick = login ?? (usable.length === 1 ? selectedPlayerLogin(usable, usable[0].id) : null);
    if (!pick) { setError(typeItIn ? "Enter your app login and password first." : "Your selected profile has no saved app login available."); return; }
    setBusy(true);
    try {
      const r = await sendDevice({ data: { deviceId: d.id, ...pick } });
      if (r?.held) toast.info("This login is already on 3 boxes. BM Support will approve this box shortly.");
      else toast.success(`Sent to ${d.name}. It will sign in within a few seconds.`);
      setManual({ username: "", password: "" }); void reload();
    } catch (err) { setError(err instanceof Error ? err.message : "Please try again."); }
    finally { setBusy(false); }
  }

  async function notMe(d: PlayerDevice) {
    if (!window.confirm(`Remove ${d.name} and tell BM Support it isn't yours?`)) return;
    try { await notMeFn({ data: { deviceId: d.id } }); toast.success(`${d.name} removed. BM Support has been told.`); void reload(); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Please try again."); }
  }

  async function remove(d: PlayerDevice) {
    const { error } = await supabase.from("player_devices").delete().eq("id", d.id);
    if (error) toast.error(error.message); else { toast.success(`${d.name} removed`); void reload(); }
  }

  return <section className="min-w-0 text-foreground">
    <div className="mx-auto max-w-7xl">
      <div className="rounded-2xl border border-primary/30 bg-background/40 p-6 shadow-2xl backdrop-blur-md">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-foreground"><Tv className="size-3.5" />BM Player</span>
        <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Link Device</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">Open BM Player to get your 6-digit linking code. Enter the app’s code below and press Link this device. Linked devices stay signed in.</p>
      </div>
      <div className="mt-6 grid items-start gap-4 xl:grid-cols-3">
        <form onSubmit={submit} className="min-w-0 space-y-5 rounded-2xl border border-primary/30 bg-background/55 p-6 shadow-2xl backdrop-blur-md">
          {target ? <div className="flex items-center justify-between rounded-md border border-primary/40 bg-primary/10 p-3 text-sm">
            <span>Sending to <strong>{target.name}</strong></span>
            <Button type="button" variant="link" size="sm" onClick={() => setTarget(null)}>Use a code instead</Button>
          </div> : <div className="space-y-1.5">
            <Label htmlFor="player-code" className="text-base font-semibold">Device linking code</Label>
            <p className="text-xs text-muted-foreground">Type the 6-digit code shown on your TV, phone or computer.</p>
            <Input id="player-code" inputMode="numeric" autoComplete="off" maxLength={6} value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" className="h-16 border-primary/40 bg-background/60 text-center font-mono text-3xl tracking-[0.6em]" />
          </div>}
          <fieldset className="min-w-0 space-y-3" disabled={busy}>
            <legend className="mb-2 text-sm font-semibold">{typeItIn ? "Your app login" : "Your saved app login"}</legend>
            {loadingAccounts ? <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Loading your logins…</p>
              : accountsFailed ? <div role="alert" className="text-sm text-destructive">Your logins could not be loaded. <Button type="button" variant="link" size="sm" onClick={() => void refetch()}>Try again</Button></div>
              : typeItIn ? <div className="space-y-3">
                <p className="text-sm text-muted-foreground">No app logins are saved on your account yet, so type in the login your app uses.</p>
                <div className="space-y-1.5">
                  <Label htmlFor="player-manual-login">App login</Label>
                  <Input id="player-manual-login" autoComplete="off" value={manual.username}
                    onChange={(e) => setManual((m) => ({ ...m, username: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="player-manual-password">Password</Label>
                  <Input id="player-manual-password" type="password" autoComplete="off" value={manual.password}
                    onChange={(e) => setManual((m) => ({ ...m, password: e.target.value }))} />
                </div>
              </div>
              : accounts.filter((account) => account.id === selectedId).map((account) => <div key={account.id} className="flex min-w-0 items-start gap-3 rounded-xl border border-border bg-background/50 p-4">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">Account {account.account_number} · {account.account_type === "multi" ? "Multi-room" : account.account_type === "triple" ? "Triple-room" : "Single account"}</span>
                  <span className="block break-all font-mono text-sm">{account.app_login_name}</span>
                  <span className="block text-xs text-muted-foreground">{account.expiry_at ? `Expiry: ${new Date(account.expiry_at).toLocaleDateString("en-GB")}` : "No expiry"}</span>
                </span>
              </div>)}
          </fieldset>
          <Button type="submit" size="lg" className="h-12 w-full text-base shadow-lg" disabled={busy || loadingAccounts || !login || (!target && code.length !== 6)}>{busy ? <Loader2 className="animate-spin" /> : <Send />}Link this device</Button>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <p className="text-xs text-muted-foreground">Link once per device. Your saved account stays here; only the temporary login delivery is deleted after the app receives it.</p>
        </form>
        <aside className="min-w-0 rounded-2xl border border-primary/30 bg-background/55 p-6 shadow-2xl backdrop-blur-md">
          {/* Account number sits opposite the heading so it is readable at a glance. */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="min-w-0 font-display font-semibold">My linked devices</h2>
            {activeNumber ? <span className="inline-flex shrink-0 items-baseline gap-1.5 whitespace-nowrap rounded-full border border-primary/50 bg-primary/25 px-2.5 py-1 text-primary-foreground" title="BM Player account number">
              <span className="text-[9px] font-semibold uppercase tracking-wide text-primary-foreground/70">Account no.</span>
              <span className="font-mono text-base font-bold leading-none tracking-[0.1em]">{activeNumber}</span>
            </span> : null}
          </div>
          {visibleDevices.length ? <div className="mt-3 space-y-4">{groupDevicesByType(visibleDevices).map((group) => <div key={group.key}>
            <h3 data-device-group={group.key} className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {group.key === "computer" ? <Laptop className="size-3.5" /> : group.key === "phone" ? <Smartphone className="size-3.5" /> : <Tv className="size-3.5" />}
              {group.label}
              <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px] font-normal normal-case tracking-normal">{group.devices.length}</span>
            </h3>
            <ul className="mt-2 space-y-3">{group.devices.map((d) => <li key={d.id} className="rounded-xl border border-border bg-background/50 p-3 transition-colors hover:border-primary/50">
            <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/20 text-primary">{deviceGroupKey(d.platform) === "computer" ? <Laptop className="size-5" /> : deviceGroupKey(d.platform) === "phone" ? <Smartphone className="size-5" /> : <Tv className="size-5" />}</span>
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{isRooms && d.room_name ? <>{d.room_name} <span className="font-normal text-muted-foreground">· {readableName(d)}</span></> : readableName(d)}</div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className={`size-2 rounded-full ${isOn(d) ? "bg-success" : "bg-muted-foreground/50"}`} />{isOn(d) ? "On" : "Off"} · {platformLabel[d.platform] ?? d.platform}</div></div>
            </div>
            {isRooms && roomEdit?.id === d.id ? <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); void saveRoom(d, roomEdit.value); }}>
              <Label htmlFor={`room-${d.id}`} className="text-xs">Which room is this device in?</Label>
              <div className="flex gap-2"><Input id={`room-${d.id}`} maxLength={40} autoFocus value={roomEdit.value} placeholder="e.g. Living room" onChange={(e) => setRoomEdit({ id: d.id, value: e.target.value })} />
                <Button type="submit" size="sm">Save</Button><Button type="button" size="sm" variant="ghost" onClick={() => setRoomEdit(null)}>Cancel</Button></div>
              <div className="flex flex-wrap gap-1.5">{ROOM_IDEAS.map((r) => <Button key={r} type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setRoomEdit({ id: d.id, value: r })}>{r}</Button>)}</div>
            </form> : null}
            <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            {isRooms && roomEdit?.id !== d.id ? <Button size="sm" variant="outline" onClick={() => setRoomEdit({ id: d.id, value: d.room_name ?? "" })}>{d.room_name ? "Change room" : "Set room"}</Button> : null}
            <Button size="sm" disabled={busy} variant="secondary" title="Only needed if the app has lost its login" onClick={() => void sendToDevice(d)}>Resend login</Button>
            <Button size="sm" variant="outline" disabled={busy} title="This box isn't mine" onClick={() => void notMe(d)}>Not me</Button>
            <Button size="icon" variant="ghost" aria-label={`Remove ${d.name}`} onClick={() => void remove(d)}><Trash2 /></Button>
            </div>
            </li>)}</ul>
          </div>)}</div> : <p className="mt-2 text-sm text-muted-foreground">No devices yet. Open BM Player on your device and enter the 6-digit code it shows above.</p>}
          {isRooms && visibleDevices.some((d) => !d.room_name) ? <p className="mt-3 rounded-xl border border-primary/40 bg-primary/10 p-3 text-xs">Give each device a room name, like Living room or Bedroom, so you can tell your boxes apart.</p> : null}
          {isRooms && visibleDevices.length ? <div className="mt-4 rounded-xl border border-border bg-background/50 p-3 text-xs text-muted-foreground">
            <p>Multi Room and Triple Room work in one home plus one phone. Only one device can watch away from home at a time, and nothing at home plays while it does.</p>
            <Button size="sm" variant="outline" className="mt-2" disabled={busy} onClick={async () => {
              try { if (!activeAccount) return; const r = await moveFn({ data: { login: activeAccount.app_login_name } }); toast.success(r.already ? "Your move request is already with BM Support." : "Sent. BM Support will approve your new home."); }
              catch (e) { toast.error(e instanceof Error ? e.message : "Please try again."); }
            }}>I've moved / new broadband</Button>
          </div> : null}
        </aside>
        <aside aria-label="Linked device VPN" className="min-w-0 rounded-2xl border border-primary/30 bg-background/55 p-6 shadow-2xl backdrop-blur-md">
          <h2 className="flex items-center gap-2 font-display font-semibold"><Shield className="size-4 shrink-0" />VPN</h2>
          {vpnFailed ? <p role="alert" className="mt-3 text-sm text-destructive">Couldn't load VPN assignments. <Button variant="link" size="sm" onClick={() => void reloadVpn()}>Try again</Button></p>
            : !vpn ? <p role="status" className="mt-3 text-sm text-muted-foreground">Loading VPN…</p>
            : vpn.slots > 0 ? <>
              <p className="mt-3 text-sm text-muted-foreground">{vpn.slots} purchased connection{vpn.slots === 1 ? "" : "s"}</p>
              <ul className="mt-3 divide-y divide-border">
                {vpn.connections.map(c => <li key={c.number} className="space-y-1 py-3 text-sm">
                  <p className="font-semibold">VPN connection {c.number}</p>
                  <p className="break-words text-muted-foreground">{c.deviceId ? c.name : "Unassigned"}</p>
                  {c.deviceId && <p className={c.status === "on" ? "text-success" : "text-muted-foreground"}>{c.status === "on" ? "On" : c.status === "connecting" ? "Connecting" : "Off"}</p>}
                </li>)}
              </ul>
              <h3 className="mt-4 text-sm font-semibold">Transfer to</h3>
              <div className="mt-2 flex flex-col gap-2">
                {visibleDevices.filter(d => !vpnHolders.some(h => h.id === d.id)).map(d => <Button key={d.id} variant="outline" disabled={vpnBusy} className="h-auto min-h-10 justify-start whitespace-normal text-left" onClick={() => setVpnTarget(d)}><Send className="size-4 shrink-0" /><span className="min-w-0 break-words">{d.room_name ? `${d.room_name} · ${readableName(d)}` : readableName(d)}</span></Button>)}
                {!visibleDevices.some(d => !vpnHolders.some(h => h.id === d.id)) && <p className="text-sm text-muted-foreground">No other linked devices available.</p>}
              </div>
            </> : <p className="mt-3 text-sm text-muted-foreground">No purchased VPN connections.</p>}
        </aside>
      </div>
    </div>
    <Dialog open={Boolean(vpnTarget)} onOpenChange={open => { if (!open && !vpnBusy) setVpnTarget(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Switch VPN to {vpnTarget ? readableName(vpnTarget) : "this device"}?</DialogTitle>
          <DialogDescription>The selected VPN is removed from its current device. Your purchase and expiry stay the same. Turn it on in the destination BM Player.</DialogDescription></DialogHeader>
        <div className="flex flex-col gap-2">
          {vpn?.connections.filter(c => c.deviceId !== vpnTarget?.id).map(c => <Button key={c.number} variant="outline" disabled={vpnBusy} className="h-auto min-h-10 whitespace-normal" onClick={() => void transferVpn(c.number, c.deviceId)}><Shield className="size-4 shrink-0" />VPN connection {c.number} · {c.deviceId ? `Move from ${c.name}` : "Assign here (unassigned)"}</Button>)}
          {vpnBusy && <p role="status" className="text-sm text-muted-foreground">Switching VPN…</p>}
        </div>
      </DialogContent>
    </Dialog>
  </section>;
}
