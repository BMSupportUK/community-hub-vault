/**
 * A steady one-second beat that keeps time while the page is out of view.
 *
 * Browsers slow a hidden page's own timers to as little as one tick a minute,
 * so they cannot tell a short computer sleep from a slowed page. A worker's
 * timer is not slowed, so a silence in its beat means the computer itself
 * stopped. Returns null where no worker can run; callers keep their own clock.
 */
export function startSleepHeartbeat(onBeat: () => void): (() => void) | null {
  if (typeof Worker === "undefined" || typeof Blob === "undefined" || typeof URL?.createObjectURL !== "function") return null;
  try {
    const address = URL.createObjectURL(new Blob(["setInterval(function(){postMessage(0)},1000)"], { type: "text/javascript" }));
    const worker = new Worker(address);
    worker.onmessage = () => onBeat();
    return () => { worker.terminate(); URL.revokeObjectURL(address); };
  } catch {
    return null;
  }
}
