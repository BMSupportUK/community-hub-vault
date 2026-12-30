import { z } from "zod";

/** One line of a BM Player "Check my connection" report. Only fixed check names and short plain notes are accepted. */
export const SELF_CHECK_IDS = ["internet", "website", "service", "speed", "vpn", "device"] as const;
export const SELF_CHECK_LABELS: Record<(typeof SELF_CHECK_IDS)[number], string> = {
  internet: "Internet connection",
  website: "BM Support website",
  service: "TV service and login",
  speed: "Speed",
  vpn: "VPN",
  device: "Device",
};
export const SelfCheckRow = z.object({
  id: z.enum(SELF_CHECK_IDS),
  status: z.enum(["ok", "warn", "fail"]),
  note: z.string().trim().max(200),
});
export const SelfCheckFields = {
  checks: z.array(SelfCheckRow).min(1).max(SELF_CHECK_IDS.length),
  verdict: z.string().trim().min(1).max(300),
  device: z.string().trim().max(80).optional(),
  version: z.string().trim().max(20).optional(),
};
export type SelfCheckReport = { checks: z.infer<typeof SelfCheckRow>[]; verdict: string; device?: string; version?: string };

const MARK = { ok: "✓", warn: "!", fail: "✗" } as const;
/** Anything that looks like a web address, host with a port or a login pair is blanked, so a report can never carry the service address or login. */
export function scrubSelfCheckText(text: string): string {
  return text
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S+/gi, "[removed]")
    .replace(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d{2,5})?(?:\/\S*)?/gi, "[removed]")
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d{2,5})?\b/g, "[removed]")
    .replace(/\b(?:username|user|password|pass|login)\s*[=:]\s*\S+/gi, "[removed]");
}
export function selfCheckTicketText(report: SelfCheckReport): string {
  const seen = new Set<string>();
  const rows = report.checks.filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)));
  return [
    "Connection check sent from BM Player", "",
    `Device: ${scrubSelfCheckText(report.device || "Unknown")}${report.version ? ` · BM Player ${scrubSelfCheckText(report.version)}` : ""}`, "",
    ...rows.map((c) => `${MARK[c.status]} ${SELF_CHECK_LABELS[c.id]}: ${scrubSelfCheckText(c.note) || (c.status === "ok" ? "OK" : "Problem found")}`),
    "", `Result: ${scrubSelfCheckText(report.verdict)}`,
  ].join("\n");
}
export const SELF_CHECK_LIMIT = 3;
export const SELF_CHECK_WINDOW_MS = 10 * 60_000;
export const SELF_CHECK_SUBJECT = "BM Player: Connection check";
