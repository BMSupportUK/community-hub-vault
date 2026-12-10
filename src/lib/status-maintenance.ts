/** Minutes before the scheduled start that the outage message is posted automatically. */
export const MAINTENANCE_LEAD_MINUTES = 5;

const partsFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  weekday: "short",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function ukParts(ms: number) {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { ...p, hour: p["hour"] === "24" ? "00" : p["hour"] } as Record<string, string>;
}

function ukOffsetMs(ms: number): number {
  const p = ukParts(ms);
  const asUtc = Date.UTC(+p["year"], +p["month"] - 1, +p["day"], +p["hour"], +p["minute"]);
  return asUtc - Math.floor(ms / 60000) * 60000;
}

/** Turns a UK office date and time ("2026-12-12T02:00") into the real moment it happens. */
export function ukLocalToIso(value: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value.trim());
  if (!m) return null;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  if (Number.isNaN(guess)) return null;
  let utc = guess - ukOffsetMs(guess);
  const again = guess - ukOffsetMs(utc);
  if (again !== utc) utc = again;
  return new Date(utc).toISOString();
}

/** The UK office date and time for a saved moment, in the shape a date-and-time field needs. */
export function isoToUkLocalInput(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  const p = ukParts(ms);
  return `${p["year"]}-${p["month"]}-${p["day"]}T${p["hour"]}:${p["minute"]}`;
}

/** "Sat, 12 Dec 2026 · 02:00" in UK office time, date before time. */
export function formatMaintenanceTime(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  const p = ukParts(ms);
  return `${p["weekday"]}, ${+p["day"]} ${MONTHS[+p["month"] - 1]} ${p["year"]} · ${p["hour"]}:${p["minute"]}`;
}

/** Returns what is wrong with a maintenance entry, or null when it can be saved. */
export function maintenanceProblem(title: string, startsAtIso: string | null, nowMs: number): string | null {
  if (!title.trim()) return "Say what's happening";
  if (title.trim().length > 200) return "Keep the title under 200 characters";
  if (!startsAtIso) return "Choose the date and time";
  if (Date.parse(startsAtIso) <= nowMs) return "Choose a date and time in the future";
  return null;
}
