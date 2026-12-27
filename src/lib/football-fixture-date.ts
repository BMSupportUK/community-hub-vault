/**
 * Turns the date printed on a fixture card into DD/MM/YYYY.
 * A card that prints only day and month ("Sunday, 27th December") takes the
 * year that puts it closest to when the post was received. The day and month
 * are never invented: anything else returns null and the post stays in review.
 */
export function resolveFixtureDate(value: string | null | undefined, received: Date): string | null {
  const text = (value ?? "").trim();
  const full = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  const short = /^(\d{2})\/(\d{2})$/.exec(text);
  if (!full && !short) return null;
  const day = Number((full ?? short)![1]);
  const month = Number((full ?? short)![2]);
  const valid = (year: number) => {
    const d = new Date(Date.UTC(year, month - 1, day));
    return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? d : null;
  };
  if (full) return valid(Number(full[3])) ? text : null;
  if (Number.isNaN(received.getTime())) return null;
  const base = received.getUTCFullYear();
  let best: { year: number; gap: number } | null = null;
  for (const year of [base - 1, base, base + 1]) {
    const d = valid(year);
    if (!d) continue;
    const gap = Math.abs(d.getTime() - received.getTime());
    if (!best || gap < best.gap) best = { year, gap };
  }
  return best ? `${text}/${best.year}` : null;
}
