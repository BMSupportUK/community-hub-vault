/**
 * Tells the website when the computer itself is locked (Windows key + L, a
 * lock on wake, a screensaver lock). A locked computer keeps the browser
 * running, so timers and page visibility cannot show it; only the browser's
 * own device-use signal can, and the browser asks the person once before
 * sharing it. Chrome and Edge on a computer have it; other browsers do not.
 */
type ScreenState = "locked" | "unlocked" | null;
interface Detector {
  screenState: ScreenState;
  addEventListener(type: "change", listener: () => void): void;
  start(options: { threshold: number; signal: AbortSignal }): Promise<void>;
}
interface DetectorClass {
  new (): Detector;
  requestPermission(): Promise<"granted" | "denied">;
}
export type ComputerLockAccess = "granted" | "prompt" | "denied" | "unsupported";

export const COMPUTER_LOCK_EVENT = "bm-computer-lock-access";
export const COMPUTER_LOCK_ASKED_KEY = "screenlock:computer-lock-asked";

const detectorClass = (): DetectorClass | null =>
  (typeof globalThis === "undefined" ? null : (globalThis as { IdleDetector?: DetectorClass }).IdleDetector) ?? null;

export function computerLockSupported(): boolean {
  return detectorClass() !== null;
}

export async function computerLockAccess(): Promise<ComputerLockAccess> {
  if (!computerLockSupported()) return "unsupported";
  try {
    const status = await navigator.permissions.query({ name: "idle-detection" as PermissionName });
    return status.state;
  } catch {
    return "prompt";
  }
}

/** Shows the browser's one-time question; call it straight from a click or key press. */
export async function askComputerLockAccess(): Promise<boolean> {
  const Detector = detectorClass();
  if (!Detector) return false;
  try {
    const granted = (await Detector.requestPermission()) === "granted";
    if (granted && typeof window !== "undefined") window.dispatchEvent(new Event(COMPUTER_LOCK_EVENT));
    return granted;
  } catch {
    return false;
  }
}

// A running detector nobody refers to can be cleared away by the browser and go silent.
const running = new Set<Detector>();

/** Calls onLocked whenever the computer's own screen is locked. Returns a stop function. */
export function watchComputerLock(onLocked: () => void): () => void {
  const Detector = detectorClass();
  if (!Detector) return () => {};
  const stop = new AbortController();
  void (async () => {
    if ((await computerLockAccess()) !== "granted" || stop.signal.aborted) return;
    const detector = new Detector();
    running.add(detector);
    stop.signal.addEventListener("abort", () => running.delete(detector));
    const report = () => { if (!stop.signal.aborted && detector.screenState === "locked") onLocked(); };
    detector.addEventListener("change", report);
    await detector.start({ threshold: 60_000, signal: stop.signal });
    report();
  })().catch(() => {});
  return () => stop.abort();
}
