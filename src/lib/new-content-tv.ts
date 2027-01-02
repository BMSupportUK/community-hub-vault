export type TvAddition = { kind: 'channel' | 'category'; id: string; title: string; category: string };
const adult = /adult|xxx|porn|18\s*\+|\+\s*18|🔞/i;
export function tvAdditionCatalog(streams: unknown, categories: unknown): TvAddition[] {
  if (!Array.isArray(streams) || !streams.length || !Array.isArray(categories) || !categories.length) throw new Error('TV catalogue unavailable');
  const names = new Map<string, string>();
  for (const row of categories) {
    if (!row || typeof row !== 'object') continue;
    const id = String(row.category_id ?? '');
    const name = String(row.category_name ?? '').trim().slice(0, 300);
    if (/^\d{1,20}$/.test(id) && name && !adult.test(name)) names.set(id, name);
  }
  const rows: TvAddition[] = [...names].map(([id, title]) => ({ kind: 'category', id, title, category: title }));
  const seen = new Set<string>();
  for (const row of streams) {
    if (!row || typeof row !== 'object') continue;
    const id = String(row.stream_id ?? '');
    const title = String(row.name ?? '').trim().slice(0, 300);
    const category = names.get(String(row.category_id ?? ''));
    if (!/^\d{1,20}$/.test(id) || !title || !category || adult.test(title) || seen.has(id)) continue;
    seen.add(id);
    rows.push({ kind: 'channel', id, title, category });
  }
  if (!seen.size) throw new Error('No usable TV channels');
  return rows;
}
