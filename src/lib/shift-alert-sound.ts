import { safeGet, safeSet } from "./safe-storage";

export const LATE_END_WARNING_MS = 2 * 60_000;

/** Presentation-only history: no shift answers or clock records live here. */
export function createShiftSoundClaimer(storage: {
  read: (key: string) => string | null;
  write: (key: string, value: string) => unknown;
}) {
  const seen = new Set<string>();
  return (userId: string, eventKey: string, target: number): boolean => {
    if (!userId || !Number.isFinite(target)) return false;
    const storageKey = `bm-shift-audio-v1:${userId}`;
    const key = `${eventKey}:${target}`;
    const memoryKey = `${userId}:${key}`;
    if (seen.has(memoryKey)) return false;
    let history: string[] = [];
    try {
      const saved: unknown = JSON.parse(storage.read(storageKey) ?? "[]");
      if (Array.isArray(saved)) history = saved.filter((v): v is string => typeof v === "string");
    } catch { /* Storage refusal or corrupt history must not crash the page. */ }
    seen.add(memoryKey);
    if (history.includes(key)) return false;
    try { storage.write(storageKey, JSON.stringify([...history, key].slice(-256))); } catch { /* In-memory fallback still prevents remount replays. */ }
    return true;
  };
}

export const claimShiftAlertSound = createShiftSoundClaimer({
  read: (key) => safeGet("session", key),
  write: (key, value) => safeSet("session", key, value),
});

export function shiftAlertSoundEvent(
  slotId: string,
  stage: "start" | "end",
  target: number,
  now: number,
  promptVisible: boolean,
): { key: string; tone: string } | null {
  if (!Number.isFinite(target)) return null;
  const overdue = now >= target;
  // The end-time clip belongs to the visible question, not a hidden toast.
  if (stage === "end" && overdue && !promptVisible) return null;
  // A late "ending soon" warning (final 2 minutes) would clash with the
  // end-of-shift question's own clip, so skip it.
  if (stage === "end" && !overdue && target - now < LATE_END_WARNING_MS) return null;
  return {
    key: `${slotId}:${stage}:${overdue ? "over" : "warn"}`,
    tone: stage === "end" && overdue ? "shift_over" : `shift_${stage}`,
  };
}