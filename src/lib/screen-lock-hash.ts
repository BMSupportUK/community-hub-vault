/** Hashing scheme shared between client and server for screen-lock codes. */
export async function hashLockCode(userId: string, code: string): Promise<string> {
  const enc = new TextEncoder().encode(`${userId}:${code}`);
  const digest = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const STAFF_LOCK_ROLES = ["admin", "management", "staff", "moderator"] as const;
export const STAFF_TIMEOUT_OPTIONS = [1, 5, 10];
export const ADMIN_TIMEOUT_OPTIONS = [1, 5, 10, 30];
export const USER_TIMEOUT_OPTIONS = [5, 10, 15, 30, 60];
export const DEFAULT_TIMEOUT_MINUTES = 15;
export const STAFF_MAX_TIMEOUT_MINUTES = 10;
export const ADMIN_MAX_TIMEOUT_MINUTES = 30;

/** The same persisted-state decision applies on cold start and app return. */
export function shouldLockScreen(
  enabled: boolean,
  savedLocked: boolean,
  lastActivity: number,
  timeoutMinutes: number,
  now = Date.now(),
): boolean {
  if (!enabled) return false;
  const timeoutMs = Math.max(1, timeoutMinutes || DEFAULT_TIMEOUT_MINUTES) * 60_000;
  return savedLocked || (Number.isFinite(lastActivity) && lastActivity > 0 && now - lastActivity >= timeoutMs);
}

export const SLEEP_GAP_SEEN_MS = 10_000;
export const SLEEP_GAP_HIDDEN_MS = 150_000;

/**
 * True when the gap between two one-second ticks shows the computer was asleep.
 * A page in view ticks every second, so ten silent seconds mean sleep. A page
 * out of view is slowed by the browser to about one tick a minute, so it needs
 * a longer silence; phones stop hidden pages entirely, so they never count.
 * With a steady background beat (see sleep-heartbeat) a computer's hidden page
 * keeps its one-second ticks, so ten silent seconds mean sleep there too.
 */
export function computerSlept(gapMs: number, seen: boolean, phone: boolean, steady = false): boolean {
  if (!Number.isFinite(gapMs)) return false;
  if (seen || (steady && !phone)) return gapMs >= SLEEP_GAP_SEEN_MS;
  return !phone && gapMs >= SLEEP_GAP_HIDDEN_MS;
}

/**
 * Wipe every persisted screen-lock flag/idle timestamp.
 *
 * A fresh sign-in must never inherit a lock left behind by an earlier session
 * (locked, app closed, signed in again) — otherwise the lock screen appears
 * immediately after the user signs in.
 */
export function clearScreenLockState() {
  if (typeof window === "undefined") return;
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("screenlock:"))
      .forEach((k) => localStorage.removeItem(k));
  } catch {}
}

/**
 * True when a saved lock flag or an expired idle timer means the screen might
 * need locking. Used to decide whether a loading screen must cover the app
 * while the real lock check runs — when nothing suggests a lock, we never hide
 * the app behind a splash.
 */
export function screenLockMayBeLocked(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("screenlock:"));
    for (const k of keys) {
      if (k.startsWith("screenlock:locked:") && localStorage.getItem(k) === "1") return true;
    }
    for (const k of keys) {
      if (!k.startsWith("screenlock:last-activity:")) continue;
      const last = Number(localStorage.getItem(k));
      if (!Number.isFinite(last) || last <= 0) continue;
      const minutes = Number(localStorage.getItem("screenlock:timeout-minutes")) || DEFAULT_TIMEOUT_MINUTES;
      if (Date.now() - last >= Math.max(1, minutes) * 60_000) return true;
    }
  } catch {}
  return false;
}
