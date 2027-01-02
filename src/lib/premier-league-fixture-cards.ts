import { z } from "zod";
import { ukListingInstant } from "./import-time";

export function isPremierLeagueGuide(title: string): boolean {
  return /\b(?:EPL|Premier League)\b/i.test(title) && !/\b(?:Scottish|Scotland|Irish|Northern|Women|Womens|Darts|Snooker|Cricket)\b/i.test(title);
}
export function discordFixtureUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && ["cdn.discordapp.com", "media.discordapp.net"].includes(u.hostname)
      && u.pathname.startsWith("/attachments/") && !u.username && !u.password && !u.port;
  } catch { return false; }
}
export const FixtureAttachment = z.object({
  url: z.string().url().refine(discordFixtureUrl),
  filename: z.string().max(300),
  size: z.number().int().min(1).max(10 * 1024 * 1024),
});
export const FixtureCard = z.object({
  title: z.string().min(1).max(300), date: z.string().min(1).max(100),
  time: z.string().min(1).max(40),
  postponed: z.boolean().optional(),
  crop: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), width: z.number().positive().max(1), height: z.number().positive().max(1) }).refine((c) => c.x + c.width <= 1.001 && c.y + c.height <= 1.001).optional(),
  path: z.string().regex(/^[0-9a-f-]{36}\/\d+\.(?:png|jpg|webp)$/i),
});
export type FixtureCardData = z.infer<typeof FixtureCard>;
export type FixturePicture = FixtureCardData & { url: string };
export function fixtureCards(value: unknown): FixtureCardData[] {
  const parsed = z.array(FixtureCard).max(200).safeParse(value);
  return parsed.success ? parsed.data : [];
}
const fixtureName = (title: string) =>
  title.toLowerCase().replace(/(?:\s*@\s*|\b(?:vs?\.?|versus|at)\b)/g, "v").replace(/[^a-z0-9]/g, "");
export function fixtureKey(card: Pick<FixtureCardData, "title" | "date" | "time">): string {
  const instant = ukListingInstant(card.date, card.time);
  return `${fixtureName(card.title)}:${instant ?? card.date}`;
}
const ukDay = (utc: number) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "numeric", year: "numeric", timeZone: "Europe/London" }).format(utc);
function fixtureDay(card: Pick<FixtureCardData, "title" | "date" | "time">): string | null {
  const instant = ukListingInstant(card.date, card.time);
  return instant === null || instant === undefined || !Number.isFinite(instant) ? null : `${fixtureName(card.title)}:${ukDay(instant)}`;
}
/**
 * A text listing that happens to carry a logo is not a fixture picture.
 * Picture posts are the picture alone, or with a short date caption.
 */
export function isFixturePicturePost(text: string): boolean {
  return text.length <= 300 && text.split("\n").filter((line) => line.trim()).length <= 3;
}
/** A newer picture of the same match on the same UK day replaces the older one. */
export function mergeFixtureCards(old: unknown, added: FixtureCardData[]): FixtureCardData[] {
  let merged = fixtureCards(old);
  for (const card of added) {
    const day = fixtureDay(card);
    const same = (c: FixtureCardData) => fixtureKey(c) === fixtureKey(card) || (day !== null && fixtureDay(c) === day);
    const at = merged.findIndex(same);
    if (at < 0) merged.push(card);
    else merged = merged.filter((c, index) => index === at || !same(c)).map((c) => (same(c) ? card : c));
  }
  return merged.slice(-200);
}
/**
 * The exact kick-off wins; otherwise the newest picture of the same match on
 * the same UK day, so a few minutes' difference between sources keeps the picture.
 * Unknown dates never match.
 */
export function matchingFixturePicture(title: string, utc: number, pictures: FixturePicture[]): FixturePicture | undefined {
  if (!Number.isFinite(utc)) return undefined;
  const name = fixtureName(title);
  const same = pictures.filter((p) => fixtureName(p.title) === name);
  return same.filter((p) => ukListingInstant(p.date, p.time) === utc).at(-1)
    ?? same.filter((p) => fixtureDay(p) === `${name}:${ukDay(utc)}`).at(-1);
}
/** Collect only real, bounded Discord attachments, including forwarded posts. */
export function collectFixtureAttachments(message: unknown): z.infer<typeof FixtureAttachment>[] {
  const result = new Map<string, z.infer<typeof FixtureAttachment>>();
  const visit = (value: unknown, depth: number) => {
    if (!value || typeof value !== "object" || depth > 4) return;
    const m = value as Record<string, unknown>;
    if (Array.isArray(m.attachments)) for (const a of m.attachments) {
      const parsed = FixtureAttachment.safeParse(a);
      if (parsed.success && /\.(png|jpe?g|webp)$/i.test(parsed.data.filename)) result.set(parsed.data.url, parsed.data);
    }
    if (Array.isArray(m.message_snapshots)) for (const snapshot of m.message_snapshots) {
      if (snapshot && typeof snapshot === "object") visit((snapshot as Record<string, unknown>).message, depth + 1);
    }
    visit(m.referenced_message, depth + 1);
  };
  visit(message, 0);
  return [...result.values()].slice(0, 10);
}
/**
 * Pictures of fixtures that started more than `staleHours` ago are no longer
 * shown (their listing has been cleared), so they are dropped and their files
 * can be removed from storage. A card whose date can't be read is kept: it is
 * never treated as finished on a guess.
 */
export function liveFixtureCards(value: unknown, nowMs: number, staleHours: number): FixtureCardData[] {
  const cutoff = nowMs - staleHours * 60 * 60 * 1000;
  return fixtureCards(value).filter((card) => {
    const instant = card.postponed ? ukListingInstant(card.date, "23:59") : ukListingInstant(card.date, card.time);
    return instant === null || instant === undefined || !Number.isFinite(instant) || instant > cutoff;
  });
}
