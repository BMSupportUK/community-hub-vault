export function normalizeHelperCode(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 6);
}

export function validateHelperCode(raw: string): { ok: true; code: string } | { ok: false; error: string } {
  const code = normalizeHelperCode(raw);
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