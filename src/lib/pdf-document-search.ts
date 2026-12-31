export type PdfSearchItem = { str: string; transform: number[]; width: number; height: number };
export type PdfSearchMatch = { page: number; items: PdfSearchItem[] };

/** Search across PDF text runs, including names split into separate runs. */
export function findPdfMatches(pages: readonly PdfSearchItem[][], query: string): PdfSearchMatch[] {
  const needle = query.trim().replace(/\s+/g, " ").toLowerCase();
  if (!needle) return [];
  const matches: PdfSearchMatch[] = [];
  pages.forEach((items, page) => {
    let text = "";
    const runs = items.map((item) => {
      const start = text.length;
      text += item.str.replace(/\s+/g, " ").toLowerCase() + " ";
      return { start, end: text.length - 1, item };
    });
    for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + needle.length)) {
      matches.push({ page: page + 1, items: runs.filter((run) => run.start < at + needle.length && run.end > at).map((run) => run.item) });
    }
  });
  return matches;
}