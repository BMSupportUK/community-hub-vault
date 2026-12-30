# BM Player: easier from the sofa — text size, Continue Watching, one search, connection check

Four improvements on every BM Player (Android and Fire TV, Windows, Mac), released together as Android/Fire TV 7.20, Windows 0.4.174 and Mac 0.1.161.

## 1. Larger text and clearer selection

- New Settings box **Text size**: Standard, Large, Extra large. Standard is what customers have today, so nobody's screen changes until they choose.
- New Settings box **Selection highlight**: Standard or Strong. Strong gives the selected tile, poster, channel, button or list row a thicker bright outline and a slight lift, so it is obvious from across the room.
- Both are remembered per device and apply to every screen: home, Live TV guide, Movies and Series, Sports guide, Settings, pop-ups and the player buttons.
- Things that must keep their shape stay the same: the TV guide keeps its fixed half-hour boxes and two-line titles, home buttons stay on one line, episode cards keep number then title. Bigger text shortens what fits rather than moving boxes.
- Phones keep their own sideways fit; the text sizes are capped there so nothing runs off the screen.

## 2. Continue Watching row on the home screen

- A row under the home buttons showing films and episodes you started but did not finish (anything under 90% watched), newest first, up to 12.
- Each card: picture, name (series name plus episode for episodes), progress bar and time left.
- OK / click resumes straight from where you stopped — no extra question. A long press (or the menu button) offers Play from beginning and Remove from this row.
- The row only appears when there is something in it, and updates as soon as you come back from watching.
- It uses the watched progress the players already keep and share across your devices, so a film started on the box shows on the computer too.
- Never shows adult items, catch-up recordings or Live TV, matching the Recently watched rule.
- Recently watched stays where it is as the full history.

## 3. Better search

- The home **Search** button opens one search that looks through Live TV, Movies and Series together. Results are grouped under those three headings with a count each; Live TV results keep their category name.
- Windows and Mac get the same single Search button in place of the three separate ones that today only open each section.
- Smarter matching in every search box (home and inside each section):
  - words in any order ("man spider" finds Spider-Man),
  - accents, punctuation and country tags ignored,
  - best matches first: exact name, then names starting with it, then the rest.
- **Recent searches**: the last 8 searches on that device are offered as one-press buttons, with a Clear button. Clearing watched history clears them too. Searches typed while the adult section is unlocked are not remembered.
- Unchanged: Sky Sports still finds New Zealand Sky Sport; adult results stay hidden as now; Live TV voice search still returns only categories and channels; Sports Guide search stays separate; Fire TV still has typed search only.
- Home voice search (where the device supports it) searches all three sections the same way.

## 4. Customer self-check

- New Settings box **Check my connection**, also offered on the "Couldn't play…" panel.
- It runs these checks one after another, each showing a tick, a warning or a cross with one plain sentence:
  1. Internet connection
  2. BM Support website reachable
  3. TV service answering and login accepted, with the subscription expiry date
  4. Speed: response time and download speed (the existing speed test, shortened)
  5. VPN on or off
  6. Device: free memory and storage, app version, whether an update is waiting
- Ends with one clear verdict and what to do, for example "Your internet is too slow for HD channels — move the box closer to the router or use a cable."
- **Send to BM Support** opens a General Support ticket for the linked account containing the results, so staff see the facts without asking. Limited to a few per ten minutes, like the existing problem reports.
- The report never contains the service address, username or password.

## Checks before release

- New automated tests for: text size and highlight choices, which items qualify for Continue Watching (unfinished only, no adult, no catch up), search matching and ordering, recent searches, each self-check verdict, and the report limit and privacy.
- Full Android and Windows/Mac test suites.
- Signed builds with the permanent key, uploaded, switched live and compared byte for byte with the live downloads.
- The website part (the new report) needs the website published.
- I cannot try the apps on a physical TV or computer; that check is yours after release.

## Technical details

- Android: `TextScale` applied in `attachBaseContext` (font scale on top of `PhoneScale`), read by `text()/button()/headerPill()/smallButton()`; `FocusStyle` supplies ring width and lift for the shared selectors. `ContinueWatching.pick(recent, progress)` reuses `WatchProgress.resumable/finished` and the Recently watched adult filter; home row built in `showHome()` with `savedCard`-style cards and themed see-through styling. `SearchMatch` (tokenised, accent-folded, ranked) replaces the `contains` test in `runSearch`, with `LiveSearch` aliases kept; `showSearchAll()` behind `chooseHomeSearch()`; `RecentSearches` in prefs. `SelfCheck` reuses `NetworkWait`, `PlaybackProblem.probe/siteReachable`, `BroadbandTest`, `BoxVpn`, `PictureMemory` figures.
- Desktop (shared by Mac): `text-scale` via Electron zoom factor from settings; `.strong-focus` class on `body`; `continue-watching.cjs`, `search-match.cjs`, `recent-searches.cjs`, `self-check.cjs` in `windows-bm-player/`, each added to both packagers' staged file lists; new `selfCheck` and `searchAll` IPC handlers gated like the others; renderer never receives provider addresses.
- Website: new device-token action `self_check` in `src/routes/api/public/player.ts` with a validated body (fixed status values, capped lengths), 3-per-10-minutes limit, ticket in the `general` category for `device.user_id`; unlinked devices get the same "link first" reply as `report`.
- No database changes.
- Versions: Android versionCode 531 / 7.20, Windows 0.4.174, Mac 0.1.161. AGENTS.md rules and memory updated for the four features.

## Optional ideas (not included)

- "Next episode" card in Continue Watching once an episode is finished.
- Staff page listing every self-check sent, beyond the ticket.

## One thing to decide separately

Saved rule: Windows BM Player must finish loading the whole playlist and guide before the customer can enter. Today it only locks the screen on the very first load; when a saved guide exists the app stays usable while updating. This plan leaves that as it is — tell me if you want it locked every time.
