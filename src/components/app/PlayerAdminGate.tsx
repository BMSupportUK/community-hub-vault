import { useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { KeyRound, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { refreshPlayerAdminGate, unlockPlayerAdminWithPin } from "@/lib/staff-pin.functions";
import { clearUnlock, isStillUnlocked, markUnlocked } from "@/lib/player-admin-unlock";
import { revokeSensitiveGate } from "@/lib/security-gates.functions";

/** Login screen for the BM Player Admin Dashboard: Staff PIN, locks after 10 minutes without activity. */
export function PlayerAdminGate({ children }: { children: ReactNode }) {
  const unlock = useServerFn(unlockPlayerAdminWithPin);
  const refresh = useServerFn(refreshPlayerAdminGate);
  const revoke = useServerFn(revokeSensitiveGate);
  const generation = useRef(0);
  const manualLock = useRef(false);
  const [lockState, setLockState] = useState<"pending" | "failed" | null>(null);
  const [until, setUntil] = useState(0), [now, setNow] = useState(Date.now());
  const [pin, setPin] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => {
    const version = generation.current;
    void refresh().then(r => { if (generation.current === version) setUntil(r.until ? Date.parse(r.until) : 0); }).catch(() => { if (generation.current === version) setUntil(0); });
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => { generation.current++; clearInterval(t); };
  }, []);
  const open = isStillUnlocked(until, now);
  useEffect(() => { if (until && !open) clearUnlock(); }, [open, until]);
  useEffect(() => {
    if (!open) return;
    let last = 0;
    const bump = () => { const t = Date.now(); if (!manualLock.current && t - last > 5000) { last = t; const version = generation.current; void refresh().then(r => { if (generation.current === version) setUntil(r.until ? Date.parse(r.until) : 0); }).catch(() => { if (generation.current === version) setUntil(0); }); } };
    const evs = ["pointerdown", "keydown", "wheel", "touchstart", "mousemove", "scroll"];
    evs.forEach((e) => window.addEventListener(e, bump, { passive: true, capture: true }));
    return () => evs.forEach((e) => window.removeEventListener(e, bump, { capture: true }));
  }, [open]);

  const lockPanel = async () => {
    manualLock.current = true;
    generation.current++;
    setUntil(0); setPin(""); setError(""); setLockState("pending");
    clearUnlock();
    try {
      const result = await revoke({ data: { gate: "player" } });
      if (!result.revoked) throw new Error("Not revoked");
      setLockState(null);
    } catch {
      setLockState("failed");
      setError("The panel is hidden, but its access could not be cleared. Retry locking before continuing.");
    }
  };

  if (open) {
    return <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 justify-end border-b border-border bg-background px-4 py-2 sm:px-8">
        <Button variant="outline" size="sm" onClick={() => void lockPanel()}><Lock className="size-4" />Lock panel</Button>
      </div>
      {children}
    </div>;
  }

  return <main className="flex min-h-0 flex-1 items-center justify-center bg-background px-4 py-10">
    <form className="w-full max-w-xl space-y-4 rounded-2xl border border-border bg-surface p-6" onSubmit={async (e) => {
      e.preventDefault(); if (lockState) return; setBusy(true); setError("");
      try {
        const r = await unlock({ data: { pin } });
        if (r.ok && r.until) { manualLock.current = false; markUnlocked(); setUntil(Date.parse(r.until)); setPin(""); } else setError(r.error ?? "Incorrect staff PIN");
      } catch { setError("Couldn't check your PIN. Try again."); } finally { setBusy(false); }
    }}>
      <div className="flex items-baseline gap-x-3">
        <div className="flex shrink-0 items-center gap-2"><KeyRound className="size-5 shrink-0 text-primary" /><h1 className="font-display text-xl font-bold">BM Player Admin login</h1></div>
        <p className="whitespace-nowrap text-sm text-muted-foreground">Staff PIN · locks after 10 minutes idle.</p>
      </div>
      <Input type="password" inputMode="numeric" autoComplete="off" autoFocus aria-label="Staff PIN" placeholder="Staff PIN" value={pin} onChange={(e) => setPin(e.target.value)} aria-invalid={!!error} />
      {error && <p className="text-sm text-destructive">{error}</p>}
      {lockState === "pending" && <p role="status" className="text-sm text-muted-foreground">Locking panel…</p>}
      {lockState === "failed" && <Button type="button" variant="outline" className="w-full" onClick={() => void lockPanel()}>Retry locking</Button>}
      <Button type="submit" className="w-full" disabled={busy || !!lockState || !pin.trim()}>{busy ? <Loader2 className="animate-spin" /> : null}Log in</Button>
      <Link to="/staff-pin" className="block text-center text-xs text-muted-foreground hover:text-foreground">Forgotten your Staff PIN?</Link>
    </form>
  </main>;
}
