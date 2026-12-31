export type FinderChannel = { name: string; category: string };
export const FINDER_MANIFEST_PATH = "sports-guides/channel-finder/current.json";
export const FINDER_PDF_PATH = "sports-guides/channel-finder/bm-sports-channel-finder.pdf";
export type FinderManifest = { fingerprint: string; checkedAt: string; updatedAt: string; channels: number; categories: number; path: string };

export function sportsFinderChannels(channels: readonly FinderChannel[]): FinderChannel[] {
  const include = /sport|^EPL\s*\||^EFL\s*\||UEFA|FA Cup|Scottish|National League|Football|PPV|Boxing|Triller|Fifa|OneFootball|Serie A|LaLiga|Formula|Moto|Rugby|Willow|Darts|Tennis|Pool|Poker|MatchRoom|DAZN|ESPN|TSN|Discovery|Viaplay|Mola|Amazon|Setanta|Flo|beIN|TOD|Astro|NBA|NFL|NHL|MLB|MiLB|MLS|Peacock|Paramount|GAA|NIFL|Ireland|Cymru|Ligue 1|Todays Live Events/i;
  const exclude = /adult|xxx|radio|test|UHD|series|movies/i;
  const seen = new Set<string>();
  return channels.flatMap((channel) => {
    if (!include.test(channel.category) || exclude.test(channel.category) || /^\s*===/.test(channel.name)) return [];
    const name = channel.name.normalize("NFKC").replace(/[\u0000-\u001f]/g, "").trim();
    const category = channel.category.trim();
    if (!name || /adult|xxx/i.test(name)) return [];
    const key = `${category}\0${name}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ name, category }];
  }).sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name, "en", { numeric: true }));
}

export function finderCoverage(category: string): string {
  if (/Australian Football League/.test(category)) return "Australian rules football";
  if (/NBA/.test(category)) return "Basketball";
  if (/NFL/.test(category)) return "American football";
  if (/NHL|Hockey/i.test(category)) return "Ice hockey";
  if (/MLB|MiLB/.test(category)) return "Baseball";
  if (/Rugby/i.test(category)) return "Rugby union / league";
  if (/Formula|Moto/i.test(category)) return "Motorsport";
  if (/Tennis/i.test(category)) return "Tennis";
  if (/Willow/i.test(category)) return "Cricket";
  if (/Darts|Pool|Poker|GAA/i.test(category)) return category.split("|").at(-1)?.trim() ?? "Specialist sport";
  if (/Boxing|PPV|UFC|Triller/i.test(category)) return "Boxing / combat sports";
  if (/EPL|EFL|UEFA|FA Cup|Scottish|National League|Football|Fifa|Serie A|LaLiga|MLS|NIFL|Ireland|Cymru|Ligue 1/i.test(category)) return "Football";
  return "Mixed sports / events";
}

/** Remove quality and transient event descriptions, but retain every actual feed number. */
export function finderLabel(raw: string): string {
  if (/^\d+\s*\|/.test(raw)) return `Event ${Number(raw.split("|")[0])}`;
  const name = raw.normalize("NFKC").replace(/\((?:no match|events? only)\)/gi, "")
    .replace(/(?:\s*\|\s*)?(?:FHD|UHD|HD\/SD|HD|SD|NowTV)\b/gi, "")
    .replace(/\s*\|\s*$/, "").replace(/[.]+$/, "").trim();
  const event = name.match(/^((?:Boxing|NFL|NBA|NHL|MLB|UFC|PPV|TrillerTv)\s*(?:Set\s*2\s*)?\d+)\s*[:|]/i);
  return (event?.[1] ?? name).replace(/\s+/g, " ").trim();
}

export function finderGroups(channels: readonly FinderChannel[]) {
  const groups = new Map<string, Set<string>>();
  for (const channel of channels) {
    const names = groups.get(channel.category) ?? new Set<string>();
    names.add(finderLabel(channel.name)); groups.set(channel.category, names);
  }
  return [...groups].map(([category, names]) => {
    const numbered = new Map<string, number[]>(), plain: string[] = [];
    for (const name of names) {
      const match = name.match(/^(.*?)(\d+)$/);
      if (!match?.[1] || !match[2]) { plain.push(name); continue; }
      const prefix = match[1].trim();
      const values = numbered.get(prefix) ?? []; values.push(Number(match[2])); numbered.set(prefix, values);
    }
    for (const [prefix, values] of numbered) {
      const sorted = [...new Set(values)].sort((a, b) => a - b), ranges: string[] = [];
      let start = sorted[0], end = start;
      for (const next of sorted.slice(1)) {
        if (end !== undefined && next === end + 1) { end = next; continue; }
        if (start !== undefined) ranges.push(start === end ? String(start) : `${start}-${end}`);
        start = end = next;
      }
      if (start !== undefined) ranges.push(start === end ? String(start) : `${start}-${end}`);
      plain.push(`${prefix} ${ranges.join(", ")}`);
    }
    return { category, coverage: finderCoverage(category), labels: plain.filter(Boolean).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).join("; ") };
  });
}