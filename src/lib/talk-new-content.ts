export type ContentKind = 'film' | 'series';
export type CatalogTitle = { id: string; title: string; poster: string | null; year: string; category: string; modified: string };
export type Episode = { key: string; label: string };
export const CONTENT_CHANNEL_SLUGS = ['new-films', 'new-series'] as const;
const ADULT = /adult|xxx|porn|18\s*\+|\+\s*18|🔞/i;
export function isContentChannel(slug: string) { return CONTENT_CHANNEL_SLUGS.some(s => s === slug); }
export function safePoster(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || /(?:localhost|^127\.|^10\.|^192\.168\.|^169\.254\.|^\[|^172\.(?:1[6-9]|2\d|3[01])\.)/i.test(url.hostname)) return null;
    // The provider serves public JPEG covers at /movie/<numeric-id>/<picture>.jpg.
    // Playback is /movie/<username>/<password>/<id> and must never be exposed.
    const publicMovieCover = /^\/movie\/\d+\/[^/]+\.(?:jpe?g|png|webp|avif)$/i.test(url.pathname);
    if ((/\/(?:live|movie|series)\//i.test(url.pathname) && !publicMovieCover) || [...url.searchParams.keys()].some(k => /password|username|token|secret|auth|key/i.test(k))) return null;
    return url.href;
  } catch { return null; }
}
export function catalogTitles(kind: ContentKind, raw: unknown, categories: unknown): CatalogTitle[] {
  if (!Array.isArray(raw) || !raw.length || !Array.isArray(categories) || !categories.length) throw new Error('Catalogue unavailable');
  const names = new Map<string,string>();
  for (const row of categories) if (row && typeof row === 'object') names.set(String(row.category_id ?? ''), String(row.category_name ?? '').trim());
  const result: CatalogTitle[] = [], seen = new Set<string>();
  for (const row of raw) {
    if (!row || typeof row !== 'object') continue;
    const id = String(kind === 'film' ? row.stream_id ?? '' : row.series_id ?? '');
    const title = String(row.name ?? '').trim().slice(0,300);
    const category = names.get(String(row.category_id ?? ''));
    // Unknown categories fail closed so an unmapped adult entry cannot enter a shared channel.
    if (!/^\d{1,20}$/.test(id) || !title || !category || ADULT.test(category) || ADULT.test(title) || seen.has(id)) continue;
    seen.add(id);
    const date = String(row.releaseDate ?? row.release_date ?? '');
    const year = /^(?:19|20)\d{2}/.exec(date)?.[0] ?? /\b((?:19|20)\d{2})\b/.exec(title)?.[1] ?? '';
    result.push({ id, title, category, year, poster: safePoster(row.stream_icon ?? row.cover), modified: String(row.last_modified ?? '') });
  }
  if (!result.length) throw new Error('No usable catalogue');
  return result;
}
const clean = (v: unknown) => typeof v === 'string' || typeof v === 'number' ? String(v).trim().replace(/\s+/g,' ') : '';
const slot = (v: string) => /^\d+(?:\.0+)?$/.test(v) ? v.replace(/\.0+$/,'').replace(/^0+(?!$)/,'') : v.toLowerCase();
export function episodeRows(raw: unknown): Episode[] {
  if (!raw || typeof raw !== 'object' || !('episodes' in raw)) throw new Error('Episode details unavailable');
  const seasons = raw.episodes;
  if (!seasons || typeof seasons !== 'object' || Array.isArray(seasons)) throw new Error('Episode details unavailable');
  const seen = new Set<string>(), result: Episode[] = [];
  for (const [season, rows] of Object.entries(seasons)) {
    if (!Array.isArray(rows)) throw new Error('Incomplete episode details');
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      const number = clean(row.episode_num), title = clean(row.title), id = clean(row.id);
      const key = season && number ? `slot:${slot(season)}:${slot(number)}` : id ? `id:${id}` : title ? `title:${slot(season)}:${title.toLowerCase()}` : '';
      if (!key || seen.has(key)) continue;
      seen.add(key);
      result.push({ key, label: (number ? `Season ${slot(season)} · Episode ${slot(number)}${title ? ` — ${title}` : ''}` : title || 'New episode').slice(0,500) });
      if (result.length > 5000) throw new Error('Episode catalogue too large');
    }
  }
  return result;
}
export function newlyAddedEpisodes(previous: string[] | null, episodes: Episode[]): Episode[] {
  if (previous === null) return [];
  const seen = new Set(previous);
  return episodes.filter(row => !seen.has(row.key));
}
export function healthyCatalog(count: number, previousCount: number): boolean {
  return count > 0 && (!previousCount || (count >= previousCount * .8 && count <= previousCount * 1.2));
}
export function unexpiredPost(expiresAt: string, now: number) { return Date.parse(expiresAt) > now; }
