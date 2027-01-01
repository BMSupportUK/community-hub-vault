import { isPremierLeagueGuide } from "./premier-league-fixture-cards";

export const fixtureGuideTitles = ["English Premier League TV Channels", "iFollow | Championship", "iFollow | League One", "iFollow | League Two", "EFL Trophy Streams", "National League TV", "Rugby Pass", "NFL Games Pass", "NBA League Pass", "NHL Center Ice", "Cymru Football TV", "Scotland Premier League Streams"] as const;
export type FixtureGuideTitle = typeof fixtureGuideTitles[number];
/** Names the same guide may carry on the website, so renaming it there never stops the bot. */
export function fixtureGuideNames(title: FixtureGuideTitle): string[] {
  if (title === "NFL Games Pass") return [title, "NFL Game Pass"];
  return title === fixtureGuideTitles[0] ? [title, "English Premier League"] : [title];
}

/** Only explicit competition labels decide routing; never infer a league from teams. */
export function footballFixtureTarget(label: string, allowRugby = false, allowNfl = false, allowNba = false, allowCenterIce = false): FixtureGuideTitle | null {
  if (/^(?:(?:VIP|UK|SC)\s*\|\s*)?(?:Scottish|Scotland)\s+(?:Premier\s+League|Premiership)(?:\s+Streams)?$/i.test(label.trim())) return "Scotland Premier League Streams";
  if (/^(?:(?:VIP|UK)\s*\|\s*)?Cymru\s+(?:Football\s+)?TV$/i.test(label.trim())) return "Cymru Football TV";
  if (allowCenterIce && /^(?:(?:VIP|UK|USA|US)\s*\|\s*)?(?:NHL\s+)?Center\s*Ice$/i.test(label.trim())) return "NHL Center Ice";
  if (allowNba && /^(?:(?:VIP|UK|USA)\s*\|\s*)?NBA\s*League\s*Pass$/i.test(label.trim())) return "NBA League Pass";
  if (allowNfl && /^(?:(?:VIP|UK|USA)\s*\|\s*)?NFL(?:\s*Games?\s*Pass|\s*Sunday(?:\s*Ticket|\s*Games?)?)$/i.test(label.trim())) return "NFL Games Pass";
  if (allowRugby && /^(?:(?:VIP|UK)\s*\|\s*)?Rugby\s*Pass$/i.test(label.trim())) return "Rugby Pass";
  if (isPremierLeagueGuide(label)) return fixtureGuideTitles[0];
  if (/\b(?:Scottish|Scotland|Irish|Northern|Women|Womens|Rugby)\b/i.test(label)) return null;
  if (/^EFL\s*Trophy(?:\s*Streams)?$/i.test(label.trim())) return fixtureGuideTitles[4];
  const competition = label.replace(/[|:]/g, " ").replace(/\s+/g, " ").trim();
  if (/^(?:UK\s+)?National\s*League(?:\s*TV)?$/i.test(competition)) return fixtureGuideTitles[5];
  if (!/^(?:(?:iFollow|EFL|Sky Bet|English)\s+)*(?:Championship|League\s*(?:One|Two|1|2))$/i.test(competition)) return null;
  const matches = [
    /\bChampionship\b/i.test(label),
    /\bLeague\s*(?:One|1)\b/i.test(label),
    /\bLeague\s*(?:Two|2)\b/i.test(label),
  ];
  if (matches.filter(Boolean).length !== 1) return null;
  if (matches[0]) return fixtureGuideTitles[1];
  if (matches[1]) return fixtureGuideTitles[2];
  return fixtureGuideTitles[3];
}
/** An explicit Cymru heading permits fixture pictures with longer listing captions. */
export function isCymruFixturePost(text: string): boolean {
  return text.split("\n").some((line) => footballFixtureTarget(line.replace(/[*_`#>]+/g, "").trim()) === "Cymru Football TV");
}
/** An explicit Scottish league heading permits pictures with listing captions. */
export function isScottishFixturePost(text: string): boolean {
  return text.split("\n").some((line) => footballFixtureTarget(line.replace(/[*_`#>]+/g, "").trim()) === "Scotland Premier League Streams");
}
export function isFixturePictureGuide(title: string): boolean {
  return title.trim().toLowerCase() === "nfl game pass" || isPremierLeagueGuide(title) || fixtureGuideTitles.slice(1).some((name) => name.toLowerCase() === title.trim().toLowerCase());
}
/** Guides whose posted pictures are shown complete, one card per picture, never cut into matches. */
export function isWholePictureGuide(title: string): boolean {
  return /^(?:rugby pass|nfl games? pass|nba league pass|nhl center ice|cymru football tv)$/i.test(title.trim());
}
