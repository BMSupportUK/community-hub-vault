import { parseSportsListingBlock } from "./sports-listing-format";

/** How long after a dated post an undated one still counts as its next part. */
export const CONTINUATION_WINDOW_MS = 30 * 60_000;

/**
 * A long listing is posted in parts and only the first part carries the date
 * ("EFL: CHAMPIONSHIP … Friday, 1st January", then "EFL: LEAGUE TWO" with no
 * date). An undated part takes the date its previous part ended on, never the
 * day it happened to be posted. `earlierTexts` is newest first.
 */
export function inheritedListingDate(text: string, earlierTexts: string[]): string | null {
  if (parseSportsListingBlock(text).some((event) => event.date)) return null;
  for (const earlier of earlierTexts) {
    const dates = parseSportsListingBlock(earlier).map((event) => event.date).filter((date): date is string => !!date);
    if (dates.length) return dates[dates.length - 1];
  }
  return null;
}
