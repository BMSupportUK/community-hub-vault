# Playlist update: a moving bar for each section

## What I checked

- The update pop-up on every BM Player has one overall bar and percentage, with one line of numbers under it. The overall bar only jumps when a whole section finishes, so during a long download it sits still even though the numbers climb.
- The provider never says in advance how many channels, films or series are coming, so a section cannot show an exact percentage on its own. The app does know how many each section had last time.

## What changes

The pop-up keeps its overall bar and percentage at the top, and gains three rows beneath it, one each for Live TV, Movies and Series:

```text
Updating playlists                          42%
[==============----------------------------]

Live TV   [==========================] ✓ 12,480 channels
Movies    [=============>------------]   8,214 films · 31.20 MB
Series    [--------------------------]   Waiting…
```

- Waiting: empty bar, "Waiting…".
- Downloading: the bar fills as items arrive, measured against how many that section had last time, and the count and MB climb beside it. It stops just short of full until the section really finishes, so it never claims to be done early.
- First ever update (no previous count to measure against): the bar shows a continuous sweeping movement instead, with the count climbing beside it.
- A gentle shimmer keeps running along the active bar even between chunks, so there is always visible movement while the app is working.
- Preparing: bar full and pulsing, "Preparing…".
- Finished: full bar, tick and final total.
- Failed: bar cleared, "Couldn't update" (or the no-internet wording from 7.18).
- The overall bar at the top also moves smoothly now, taking its share from each section's bar instead of jumping per section.
- Only the sections being updated are listed, so a single-tile refresh shows one row.

Applies to Android, Amazon Fire TV, Windows and Mac. The TV guide step on Windows and Mac keeps its existing line.

## Checks and release

- Tests for the bar rule: fills against last time's count, never reaches full before finishing, sweeps when there is no previous count, full on finish, cleared on failure, overall bar is the average of the rows.
- Run the full Android and desktop suites.
- Release Android/Amazon 7.19, Windows 0.4.173 and Mac 0.1.160 straight after the tests pass, and confirm the live downloads match.
- Not tested on physical devices.

## Technical details

- New pure `PlaylistBars` (Android Java) and `playlist-bars.cjs` (desktop), kept in step: per-section state `waiting | downloading | preparing | done | failed`, `fraction(received, previousCount)` capped at 0.95 while downloading, `indeterminate` when `previousCount <= 0`, overall = mean of section fractions (categories step counts as the first 5%).
- Previous counts: Android saves `pl_count_<kind>` in prefs when a list is written; desktop stores them in the existing settings store on each successful catalogue.
- Android `MainActivity`: `showPlaylistDialog`/`renderPlaylistProgress` build one row per queued kind (label, horizontal `ProgressBar` with `setIndeterminate` for the sweep, status text); `updatePlaylists` feeds `PlaylistDownload` counts into `PlaylistBars`; shimmer via a looping alpha `ObjectAnimator` on the active bar. Existing `plCounts`/`plReceiving` line is replaced by the rows; `PlaylistCountsTest` updated.
- Desktop `electron/main.cjs` `refresh()` adds `sections: [{kind,label,state,fraction,indeterminate,text}]` to the existing `progress` event; `renderer/app.jsx` progress modal renders the rows; `app.css` gets `.section-bar` with a keyframe shimmer and an indeterminate sweep. `playlist-counts.test.cjs` extended.
- Versions: Android versionCode 530 / 7.19; Windows 0.4.173; Mac 0.1.160. Upload files first, then switch the build rows.
- AGENTS.md: amend the existing playlist-download rule in `tv-player/app/AGENTS.md` to mention per-section bars measured against the previous count.
