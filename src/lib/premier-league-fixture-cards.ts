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
  path: z.string().regex(/^[0-9a-f-]{36}\/\d+\.(?:png|jpg|webp)$/i),
});
export type FixtureCardData = z.infer<typeof FixtureCard>;
export type FixturePicture = FixtureCardData & { url: string };
export function fixtureCards(value: unknown): FixtureCardData[] {
  const parsed = z.array(FixtureCard).max(200).safeParse(value);
  return parsed.success ? parsed.data : [];
}
export function fixtureKey(card: Pick<FixtureCardData, "title" | "date" | "time">): string {
  const instant = ukListingInstant(card.date, card.time);
  const name = card.title.toLowerCase().replace(/\bvs?\.?\b/g, "v").replace(/[^a-z0-9]/g, "");
  return `${name}:${instant ?? "unknown"}`;
}
export function mergeFixtureCards(old: unknown, added: FixtureCardData[]): FixtureCardData[] {
  const merged = new Map(fixtureCards(old).map((c) => [fixtureKey(c), c]));
  added.forEach((c) => merged.set(fixtureKey(c), c));
  return [...merged.values()].slice(-200);
}
/** Only complete exact fixture matches replace text. Unknown dates never match. */
export function matchingFixturePicture(title: string, utc: number, pictures: FixturePicture[]): FixturePicture | undefined {
  if (!Number.isFinite(utc)) return undefined;
  return pictures.find((p) => ukListingInstant(p.date, p.time) === utc
    && fixtureKey(p).split(":")[0] === fixtureKey({ title, date: p.date, time: p.time }).split(":")[0]);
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
