import { AsyncLocalStorage } from "node:async_hooks";

type Waiter = { waitUntil?: (task: Promise<unknown>) => void };
const current = new AsyncLocalStorage<Waiter>();

/** Called by the server entry so handlers can keep working after they reply. */
export function withRequestContext<T>(ctx: unknown, run: () => T): T {
  return ctx && typeof ctx === "object" ? current.run(ctx as Waiter, run) : run();
}

/**
 * Keeps `task` alive after the response is sent. Returns false when the host
 * offers no way to do that (tests, local dev), so the caller finishes inline.
 */
export function afterResponse(request: Request, task: () => Promise<unknown>): boolean {
  const onRequest = (request as Request & Waiter).waitUntil;
  const ctx = current.getStore();
  if (typeof onRequest === "function") { onRequest.call(request, task()); return true; }
  if (ctx && typeof ctx.waitUntil === "function") { ctx.waitUntil(task()); return true; }
  return false;
}
