---
name: sports import formats
description: Provider sports listing row formats and verification expectations for imports
type: feature
---
Sports imports must keep channel labels separate from event names.
Event titles must use `v` as the matchup separator, not `&`. Normalize imported `x`, `v.`, `vs`, and spaced `&` matchup separators to `v` while leaving channel names untouched. This corrects the prior `&` rule at the user's explicit request.
Any event without its own day or date always uses today's UK date. Never infer tomorrow merely because its clock is earlier than the previous event; only an explicit day/date may move it.

Known formats:
- Tennis TV / MLS style: `Event @ Sep 23 9:30 PM - Competition :Channel 01` means event title is before `@`, optional competition is appended, and the text after `:` is the channel.
- Provider timestamp style: `MLB 01 : Nationals x Tigers start:2026-09-23 18:10:00 stop:...` means `MLB 01` is the channel and `Nationals x Tigers` is the event.
- Named provider timestamp style: `wnba: 1 name: New York Liberty x Atlanta Dream start:...` means `WNBA 1` is the channel and the `name:` value is the event.

Before claiming an import fix, verify the parser with Bun against the real post format and check the stored guide body in the database.
- Channel-first pipe style: `Rugby Pass 01 | Ultimate Sevens Rugby - London Grand Final 17:30` → channel before `|`, event after, trailing clock is the time. `VIP | Provider` lines are headings, not events.
- Game Pass colon style: `US | NFL Sunday Ticket` is a heading only. `NFL01: Falcons @ Packers 01:15` means event `Falcons & Packers`, channel `NFL 01`, and time `01:15`; never use the heading as the event name.
Every new format: add it here, Bun-test raw AND round-trip, then repair the draft — never make the user report it twice.
- Competition headings: an explicit post heading that doesn't match the selected guide is no longer blocked — it is carried onto every event name instead (e.g. a post headed "# ICC ODI" imported into the "Men" guide produces "ICC ODI: India v West Indies"). Section headings are still never appended to the preceding event's channel list.
- Provider `start:` stamps are already UK wall-clock time — never add the BST hour.
- Triller TV rows are `Triller TV | Event N: title time`: remove `Event N` from the event title, but preserve its number in the channel as `Triller TV N` (for example, `Event 4` uses channel `Triller TV 4`). Keep the trailing time.
- Setanta colon style: `Setanta: 1: Panathinaikos - Paris start:...` → channel `Setanta 1`, event `Panathinaikos & Paris`.
- Flosports (Flo College / Flo Racing) `Event @ Sep 24 12:00 PM :Flo College 01` times are US Eastern; convert to UK automatically.

## Peacock "title above slot" dump
"Title" line, then "- DD-MM-YYYY 11:00 AM until DD-MM-YYYY 9:30 PM - PEACOCK 0 HD". Each pair is reordered to slot → title → channel before parsing. "ISO 2 V 9.25.26" — a V before a date is a feed tag, never "vs"/"&".
- UFC Fightpass uses the same "title above slot" dump as Peacock, under a heading like `**## UFC FIGHTPASS**` and with slot lines that may start with " - ". The heading must never become the first fight's title. Times are UK wall-clock time (GMT/UK import choice). `VS` changes to `&`. Example: `00:55 · UFC BJJ 11: MUSUMECI & MITCHELL · UFC 1 HD`.
- DAZN uses the same title-above-slot dump. Ignore an isolated one-letter marker between the title and slot. A final clipped channel suffix such as `Dazn 13 H` means `Dazn 13 HD`. Merged queue items must clear inherited single-post date, time and channels; the raw merged post owns each event's values. Merged inline rows such as `Czechia vs. England - DD-MM-YYYY ... - Dazn 10 HD` are complete rows. A qualifier such as `- Beto Avila - DD-MM-YYYY ...` extends the title above and forms its own event.
- ESPN+ uses the same title-above-slot dump (`Title` then `- 25-09-2026 8:55 PM until ... - ESPN 5 HD`), UK wall-clock times. Rules: keep `#11`-style rankings in titles (`#11 TCU & Cincinnati`); a show name like `Fri, 9/25 - ESPN FC` stays whole — never split `ESPN FC` off as a channel; re-importing into an existing guide drops entries already more than 10 hours past their start so yesterday's list never stays on top. If a post carries another provider's rows (e.g. DAZN slots at the top of an ESPN post), they belong to that provider's guide, not ESPN+.
- Every import runs the double-check (`checkSportsImport`): missing time, channel-as-title, leftover slot text, missing channel, duplicates, stale >10h, dropped timed rows, and exact read-back. Errors block import unless the admin ticks "import anyway". When fixing a new format, make the check pass on the real post.
- Super League Plus colon-time-first style: `Super League Plus 01:  20:00 Leeds Rhinos vs Warrington Wolves` → channel `Super League Plus 01`, time `20:00` (UK), event `Leeds Rhinos & Warrington Wolves`. Works for any `Channel NN: HH:MM Title` row.
- URC / Premier Sports region-tag style: channel rows `UK | Premier Sports 1` / `IRE | Premier Sports 1` → KEEP the region, normalise to `UK Premier Sports 1` / `IRE Premier Sports 2`. UK and IRE are different feeds — never strip the tag.
- Scottish Cup region-suffix style: `8:00pm UK / 3:00pm ET`, `QUEEN OF THE SOUTH v RANGERS B`, then `Premier Sports 1 UK` and `Premier Sports 1 IRE` → 20:00 BST, `QUEEN OF THE SOUTH v RANGERS B`, channels `UK Premier Sports 1` and `IRE Premier Sports 1`. The UK and IRE channels are distinct; move the suffix to the front, never discard it. Repair stored guides as well as future imports.
- Coupang pipe + double-slash style: `Coupang 1 | Azerbaijan Grand Prix Race // UK Sat 26 Sep 11:15am // ET Sat 26 Sep 6:15am` → channel `Coupang 1`, event, UK time and the row's own date. Rows containing `//` must never be split by the Rugby Pass channel-pipe rule (that broke it before).
- Stan Sport event style: `Stan event: EventS1 name: Harlequins v Bath - PREM Rugby Round 1 start:2026-09-25 19:40:09 stop:...` → channel `Stan Event S1`, event is the complete `name:` value (`v` → `&`), time from `start:` as UK wall-clock time (no BST shift). Heading `**STAN Sport**` and `---` are not events. On saved read-back, punctuation inside the name stays in the name: `Seoul: Day 5 - WTA 250` must not turn `WTA 250` into a channel, and `Day 1 • Night Session - Laver Cup 2026` must remain one title.

## NHL Center Ice (US | NHL Center Ice)
Raw: `NHL | 01 - 7pm ET | 12am UK` then fixture on next line (`Bruins at Capitals`).
Rule: the ET clock is authoritative and is converted to the correct UK date/time; ignore any supplied UK clock because it may be wrong. Unlabelled clocks imported into the NHL Center Ice guide are also ET. Title = next line and channel = `NHL 01`.
Header `US | NHL Center Ice` is dropped. Tested: 3 rows -> 3 events (12am/12:30am/1am, NHL 01/02/03).
Evening-ET rows that are after midnight UK are tagged with the next UK weekday so they post on the right day.
- Cymru TV channel-first bracket style: `Cymru Football 1 - Barry Town United - Connah’s Quay Nomads [26th Sep - 2:25pm BST]` → channel `Cymru Football 1`, event `Barry Town United v Connah’s Quay Nomads`, date `26th Sep`, and time `2:25pm BST`. Every row owns its bracketed date/time; the `UK | Cymru TV` heading is never an event.

## Scottish Cup channel break (permanent)
Source lists "Premier Sports 1 UK" and "Premier Sports 1 IRE" on separate lines. Keep each channel on its own line with the exact source names — never join with " | " and never reorder to "UK Premier Sports 1". Formatter: regional-suffix (UK/IRE) channel lists are output one per line.

## Scottish Cup Streams row (permanent)
Source: "ˢ ᴾ ᶠ ᴸ Cup 01 | 20:00 Queen of the South vs Rangers II" (channel | leading time + event, one line). Break into time / "Queen of the South v Rangers II" / channel "SPFL Cup 01". Small-letter tags convert to plain capitals.

## UFC Streams multi-slot post (permanent)
Source: "**UFC Fight Night: A vs. B**" / "`10pm | 11pm | 1am UK`" / "UFC 01" / "UFC 02" / "UFC 03". Every time carries the complete channel list: UFC 01, UFC 02 and UFC 03. Never pair channels to times by position. After-midnight am slots roll to the next day.

## UFC repeated title-time-channel blocks (permanent)
Source repeats `**UFC 332 : Early Prelims**`, then ``9:00pm UK | 4:00pm ET``, then that slot's channel lines. Each bold title belongs to the time directly below it, and only the channels below that time belong to the event. A title beginning `UFC NNN` is still an event title, never a channel. A slot explicitly labelled `UK Sun` rolls to Sunday while retaining every listed channel.

## Rugby Pass multi-channel post (permanent)
Source: "Rugby Pass 01 | Lions v Leinster 12:00" rows, with bare continuation rows like "Stade Francais v Lyon 15:30" under a channel row. Each "Channel NN | Event HH:MM" row splits into time / event / channel; every bare "Event HH:MM" continuation row inherits the channel of the row above it, so each fixture keeps its own channel (e.g. Rugby Pass 02 gets Perpignan v Bordeaux Begles, Stade Francais v Lyon and Zebre v Bulls). Only applies when the post contains channel-pipe rows.

## Overnight rollover on daily posts (permanent)
Only early-morning times (before 06:00) that follow a later time in the same date group move to the next day. NEVER chain rolls and never carry the rolled date forward — daytime events stay on the post's date. "Todays Live Events" posts list channel blocks out of time order (e.g. 20:00, 12AM, 17:00, 12AM, 18:00), so chaining spread one day's events across four days.

## Fubo Sports post (permanent)
Format: `Fubo Sports 1 | Show name // UK Sat 26 Sep 11:00am // ET Sat 26 Sep 6:00am`. Channel before the pipe, show after, use the UK date/time (ignore ET). Show names containing the brand (e.g. "Fubo Sports News") are valid titles — never flag as channel/title swapped when the row's channel is a real channel label.

## Duplicate listings (permanent)
Same date + time + event name + same channel(s) = duplicate; keep one. Cleared automatically on import/merge and when a guide is saved as published. Same event on a different channel is NOT a duplicate.

## UK Women's Football / FA Player (permanent)
Format: heading `**UK | FA Player | Women's Football**` then rows `WF00: 13:30 Charlton Athletic vs Manchester City`. Code before the colon (WF00, WF01…) is the channel; leading time; event. Club names with "&" (Brighton & Hove Albion) keep the "&" when the row already has vs/v.

## National League TV (permanent)
Format: heading `**National League**` then rows `National League 1 - Aldershot vs. Tamworth (3:00 PM)`. Channel before the first dash, fixture after (`vs.` → `v`, club `&` kept), bracketed time is UK time. Tested: 17 rows → 17 events, zero check issues.

## MLB Extra Innings dash + bracketed date (permanent)
Format: heading `**US | MLB Extra Innings**` then rows `MLB 1 - Mets vs. Nationals [26th Sep - 5:35pm BST]`. Channel before the dash, fixture after (`vs.` → `v`), and the bracket carries BOTH the date and the UK time (`26th Sep - 5:35pm BST`) — the bracketed date wins over any post-level date, so after-midnight games dated the next day stay on that day. A written BST/GMT/UK label is kept so the guide shows the labelled 24h clock. Tested: 13 rows → 13 events, zero check issues. Older `MLB 01 : Cubs x Red Sox start:...` rows still import as before.

## MLB Extra Innings "event N name:" style (permanent)
Row: `MLB event 1 name: Mets x Nationals start:2026-09-27 18:05:00 stop:...` → channel `MLB 1`, event `Mets v Nationals`, UK time from `start:` (no BST shift). Tested on the real queued post: 15 events, 0 issues.

NFL Sunday Ticket untimed programme rows such as `NFL15: Redzone - Week 6`: RedZone is a programme, never a channel of the game above. With no start time the row is skipped, never attached as channels. Test: 'NFL Sunday Ticket untimed Redzone programme row never attaches to the game above'.
NFL Sunday Ticket rows are `NFL NN: ET time | UK time` or `NFL | NN - [SNF] ET time | UK time`, with the fixture on the next line: use the stated UK time as-is (never convert ET), channel `NFL NN`, ignore TNF/SNF/MNF labels, and drop the `US | NFL Sunday Ticket` header. Pipe rows must never be split by the FA Player (WF) colon rule.

## NBA League Pass (permanent)
Rows are `NBA NN: Fixture ET time | UK time` on one line under `US | NBA League Pass`. Use the stated UK time, remove the ET clock from the fixture, normalize `vs` to `v`, set channel `NBA NN`, and drop the provider header. Evening ET games showing an after-midnight UK time belong to the next UK day.

## WST / snooker title-time-channel layout (permanent)
Source repeats `**Event title**`, then ``UK time | ET time``, then one or more channel lines. The title belongs to the time below it, and the channels below that time belong to the same event. Example: `**Shenzhen Open**` / `7:00am UK | 2:00am ET` / `TNT Sports 1 & 2` becomes `07:00 BST`, `WST: Shenzhen Open`, channels `TNT Sports 1` and `TNT Sports 2`. Repeated sessions must never use the event title as a channel or the channel line as the event name.

## Asian Games title-time-channel layout (permanent)
Source: `**## ASIAN GAMES**`, `**Aichi Nagoya 2026**`, ``11:00pm UK | 6:00pm ET``, `beIN Sports English 1 & 2`. Output: `23:00 BST`, `ASIAN GAMES: Aichi Nagoya 2026`, channels `beIN Sports English 1` and `beIN Sports English 2`. The competition heading prefixes the event; the numbered beIN feeds remain separate channels.

## Other Sport shared-heading manual split (permanent)
Source may arrive with literal escaped `\\n` line breaks. A shared `**## OTHER SPORT: MONDAY 28 SEPTEMBER**` heading covers Greyhound Racing at `11:05am UK / 6:05am ET`, then Ultimate Pool at `6:00pm UK / 1:00pm ET`. Splitting at the second time preserves both events, copies the shared heading, and keeps all UK/Australia channel lines.

All permanent provider layouts must have parser regression coverage. Every importer change must run the complete sports-import format test file as well as the real post's safety and round-trip checks.

## Manual queue splitting (permanent)
Splitting a multi-event post at the second event must keep both events. A chosen split point may include a heading immediately above it, but must never jump backwards or forwards to an unrelated heading. Blank/decorative rows are not valid split choices. When both halves share one provider/date heading, copy that heading into the second half so both queued listings retain their context.

## ESPN+ ranked team at line start (permanent)
`#10 Notre Dame vs. UIC` — a `#` followed by a digit is a ranking, never a markdown heading. Headings need `#` then a non-digit. `vs.` also blocks heading detection. Tested on the real 38-row post: 38 events, 0 issues.

## Tennis TV (VIP | Tennis TV)
Rows `A vs B @ Sep 30 05:00 AM - ATP Tokyo :Tennis 01` → event "A v B - ATP Tokyo", channel "Tennis 01".
Untimed follow-on rows `A vs B - WTA Beijing :Tennis 10` are skipped — never attached as channels of the event above (they have no start time). Permanent test in tests/sports-import-formats.test.ts.
- Rugby Pass channel blocks: "Rugby Pass NN:" (or "RpassNN:") heading, fixtures "Event HH:MM" below or inline, several per row allowed → each fixture becomes its own event on that channel (Rugby Pass NN). Test: 'Rugby Pass channel blocks'.

## NBA League Pass weekday-clock rows (permanent)
New style: `NBA  01: Nets vs Hornets 12:00am Wed` — fixture and a UK clock with its weekday on one row, no ET|UK pair. The clock is the stated UK time; the weekday pins the date. Output: `00:00 BST` on that weekday, `Nets v Hornets`, channel `NBA 01`. The older `NBA 01: Fixture 7pm ET | 12:00am UK` layout still works. Test: 'NBA League Pass rows with a UK clock and weekday import on the stated day'.

## Date handling (permanent)

ET→UK conversion (`sourceTimeToUk`/`sourceTimeToUkParts` in src/lib/import-time.ts) takes an optional `nowMs`; `checkSportsImport` passes its pinned `nowMs` through `formatSportsListingBlock` so date-pinned tests never depend on the real clock. Default is `Date.now()`, so live imports are unchanged.

## NBA time-first "@" layout (permanent)
`# NBA`, then `12:00am UK THU / 7:00pm ET WED`, `**TIMBERWOLVES @ PACERS**`, then channel lines (`NBA TV CA`, `NBA TV US`). `@` is a matchup separator: the line below the time is the title, the line above the next time stays the previous game's channel. Output `00:00 BST` Thursday, `NBA: TIMBERWOLVES v PACERS`, channel `NBA TV CA`. Test: 'NBA time-first slots with @ matchups'.

- Premier League fixture layout (`## Home v Away`, `12:30pm UK / 7:30am ET`, blank-separated channel groups): each channel group becomes its own block with the same fixture name and KO time (usually 3 blocks). `EPL | Premier League` → `EPL Premier League`; `Hub Premier 1 & 5` → two channels.
- EPL queue cards show a single one-press "EPL split — one listing per fixture" button (isEplFixturePost detection) that replaces the generic split buttons; it runs the per-fixture section split and each fixture imports into its channel-group blocks.

## EPL Team Channels guide (permanent)
`EPL | Premier League` and `EPL | Premier League Hub` are provider headings, never channels — dropped in every guide. The "Team Channels" guide (title match /team channels/i) keeps ONLY the two team `… EPL ˢᴰ` feeds per fixture (splitFixtureChannelBlocks sdOnly). Stored guide repaired 2026-10-10. Test: 'Team Channels guide keeps only the two team SD channels per fixture'.

## Scotland Premier League Streams (permanent)
Every fixture in this guide gets the exact channel label `Under Team Channels`; retain any supplied channels and do not duplicate the label on read-back or merge. The label belongs beneath Available channels, never in the event title. Do not apply this rule to the separate Scotland Premier League Channels guide.
- Rugby Pass channel-header posts: a fixture wrapped over two lines (line ending in " v") is joined back into one fixture and keeps its Rugby Pass channel.

## Stan Sport guide (permanent)
Guide title matching /\bstan\b/i: the same event listed once per channel (e.g. "Stan 1 HD" and "Stan event 01"), same day, start times within 30 min, is ONE card carrying every channel; most-listed start time wins. Applied on import merge and editor save. Other guides keep same-event/different-channel entries separate. Test: tests/sports-stan-combine.test.ts.

## Boxing triple-pipe rows
`Boxing NN | Fight | Start - End Session` keeps the fight and session as the event name, the two clocks as start/end, and only `Boxing NN` as its channel. Notes beginning "Please note" are not events. Preserve every numbered feed, including the separate early prelims and prelims, through save and player read-back.
