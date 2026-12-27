import { parseSportsListingBlock } from "./sports-listing-format";
import { checkSportsImport } from "./sports-import-check";

export function isRugbyPassPost(raw: string): boolean {
  const heading = raw.split("\n").map((line) => line.replace(/[*_`#>]/g, "").trim()).find(Boolean) ?? "";
  return /^(?:(?:VIP|UK)\s*\|\s*)?Rugby\s*Pass$/i.test(heading)
    && /(?:Rugby\s*Pass|Rpass)\s*\d{1,2}\s*[:|]/i.test(raw);
}

export function prepareRugbyPassImport(raw: string, received: string) {
  if (!isRugbyPassPost(raw)) throw new Error("This is not a Rugby Pass listing.");
  const nowMs = Date.parse(received);
  if (!Number.isFinite(nowMs)) throw new Error("The post date could not be read.");
  const parsed = parseSportsListingBlock(raw);
  if (parsed.some((event) => !event.date)) throw new Error("Add the match date to this Rugby Pass post, then send it again.");
  const checked = checkSportsImport(raw, "gmt", nowMs, "Rugby Pass");
  const clocks = raw.match(/\b\d{1,2}:\d{2}\b/g) ?? [];
  if (!checked.formatted || checked.errors || checked.events.length !== clocks.length
    || checked.events.some((event) => event.title.includes("|"))
    || checked.events.some((event) => !event.channels.length || event.channels.some((channel) => !/^Rugby Pass \d{2}$/i.test(channel)))) {
    throw new Error("The Rugby Pass times or channels need review. No guide was changed.");
  }
  return { raw: checked.formatted, count: checked.events.length };
}