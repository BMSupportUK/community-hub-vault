export function normalizeHelperCode(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 6);
}

export function validateHelperCode(raw: string, required = false): { ok: true; code: string } | { ok: false; error: string } {
  const code = normalizeHelperCode(raw);
  if (required && code.length !== 6) return { ok: false, error: "Enter all 6 digits shown on your Device." };
  if (code.length === 0 || code.length === 6) return { ok: true, code };
  return { ok: false, error: "Enter all 6 digits shown on your Device, or leave it blank to share the code in chat." };
}

export function helperReadyTicketMessage(code: string): string {
  const clean = normalizeHelperCode(code);
  if (clean.length === 6) {
    return `My Device is set up with BM Remote Helper and ready for remote support. Helper code: ${clean.slice(0, 3)} ${clean.slice(3)}.`;
  }
  return "My Device is set up with BM Remote Helper and ready for remote support. I have my six-digit code ready when you connect.";
}

/** Result of attaching the live Helper code to a ticket; null means the Device is now linked. */
export function helperCodeLinkError(result: string | null | undefined): string | null {
  if (result === "ok") return null;
  if (result === "busy") return "A screen share is already running for this ticket. End it before connecting another Device.";
  if (result === "locked") return "Too many wrong codes. Wait ten minutes, then type the code showing on your Device.";
  if (result === "invalid") return "That code isn't live. Codes change every few minutes — type the one BM Remote Helper is showing on your Device right now.";
  return "We couldn't connect your Device. Try again.";
}
