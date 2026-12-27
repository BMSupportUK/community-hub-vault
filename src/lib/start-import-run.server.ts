const START_ATTEMPTS = 3;
const START_TIMEOUT_MS = 5000;

/**
 * Starts a sports-bot import by workflow id. Each attempt is cut off and repeated
 * with the same key, so a stalled call cannot leave the Discord reply waiting and
 * a repeat never starts the import twice.
 */
export async function startImportRun(workflowId: string, input: Record<string, unknown>, idempotencyKey: string) {
  const { startRun } = await import("@lovable.dev/workflows-sdk");
  let last: unknown;
  for (let tryNo = 1; tryNo <= START_ATTEMPTS; tryNo++) {
    const began = Date.now();
    try {
      const run = await startRun(workflowId, input, { idempotencyKey, signal: AbortSignal.timeout(START_TIMEOUT_MS) });
      console.log(`[import start] ${workflowId} started on try ${tryNo} in ${Date.now() - began}ms`);
      return run;
    } catch (error) {
      last = error;
      console.error(`[import start] ${workflowId} try ${tryNo} failed after ${Date.now() - began}ms:`, error instanceof Error ? `${error.name}: ${error.message}` : error);
      if (error && typeof error === "object" && (error as { retryable?: boolean }).retryable === false) break;
    }
  }
  throw last instanceof Error ? last : new Error("The import could not be started.");
}
