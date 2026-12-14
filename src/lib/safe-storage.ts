/** Browser storage that never throws: phones in private browsing or with storage blocked refuse reads and writes. */
type Kind = "session" | "local";
function store(kind: Kind): Storage | null {
  try { return typeof window === "undefined" ? null : kind === "session" ? window.sessionStorage : window.localStorage; } catch { return null; }
}
export function safeGet(kind: Kind, key: string): string | null {
  try { return store(kind)?.getItem(key) ?? null; } catch { return null; }
}
export function safeSet(kind: Kind, key: string, value: string): boolean {
  try { const s = store(kind); if (!s) return false; s.setItem(key, value); return true; } catch { return false; }
}
export function safeRemove(kind: Kind, key: string): boolean {
  try { const s = store(kind); if (!s) return false; s.removeItem(key); return true; } catch { return false; }
}
