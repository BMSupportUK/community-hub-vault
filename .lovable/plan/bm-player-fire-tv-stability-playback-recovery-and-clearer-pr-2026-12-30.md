# BM Player: Fire TV stability, playback recovery and clearer problem messages

Covers the three improvements chosen: Fire TV stability, playback recovery, clearer error messages. Android and Amazon Fire TV only. One new BM Player release at the end (7.18).

## What I checked first

- The only three "closed by Android" reports are from Fire TV on Android 11, sent by versions 6.97, 7.10 and 7.14. BM Player was using 135 MB, 218 MB and 226 MB when it was closed.
- No report has arrived yet from 7.15 or later, so nothing so far says what was playing or how short of memory the stick was. The cause of the closures is still not confirmed.
- BM Player already halves its picture stores on sticks with 1.5 GB or less and empties them when Android warns it is short. Sticks with 2 GB get the full-size stores.
- BM Player already reconnects a dropped stream (up to 8 tries, then the backup engine, then the other engine). When all of that fails it shows a short note and throws the customer back to the menu.
- Every playback failure shows the same sentence: "This channel isn't working right now…". The app never checks whether the box has internet before blaming the channel.

## 1. Fire TV stability

1. Make the closure report useful: add how the memory was split (app data, video, pictures) at the last warning, so the next report names the real cause instead of one total.
2. Use less memory on small sticks, which is safe whatever the cause turns out to be:
   - Count 2 GB sticks as small, so they get the half-size picture stores too.
   - Empty the poster and logo stores the moment something opens full screen. They are not on the picture while watching and reload from the box's saved copies on the way back.
   - On small sticks, lower the ceiling on how much video is held in memory ahead of the picture.
3. Leave the saved playlists alone, so Live TV, Movies and Series still open at once.

## 2. Playback recovery

1. Wait for the internet instead of wasting tries: if the box loses its connection, the player shows "Waiting for your internet…" and carries on by itself the moment it returns, rather than using up its 8 tries and giving up.
2. Stop throwing the customer out: when every reconnect and both engines have failed, the player stays open on a simple panel with:
   - Try again (films and episodes carry on from where they stopped)
   - Swap channel (live only, where another version exists)
   - Report a problem
   - Close
3. After Android closes the app while something was on the picture, the next opening offers "Carry on watching <name>?" once. Never offered for adult channels or adult media.

## 3. Clearer problem messages

One plain message for each real cause, each with Try again, and never showing a server address or login:

| Cause | Message |
| --- | --- |
| Box has no internet | "Your internet isn't connected. Check your Wi-Fi or cable." |
| Provider refused the login | "Your service login wasn't accepted. It may have expired or be in use on too many devices." |
| That channel or film is down | "This channel isn't working right now. Try another, or report it." |
| Provider not answering at all | "The TV service isn't answering right now. Please try again in a few minutes." |
| Anything else | The current general message |

The same wording is used for the preview box, the full-screen player and the backup engine, and for playlist updates on the home tiles.

## Checks and release

- New tests for: which sticks count as small, the stores emptying when full screen opens, waiting for the internet without using a try, the stay-open panel's buttons per kind, the carry-on offer skipping adult items, and each cause choosing its message with no address in it.
- Run the full Android suite (556 tests today).
- Build, sign with the permanent BM key and release 7.18 for Android and Amazon straight after the tests pass.
- I can't test on a physical Fire TV. Whether closures stop will show in the reports from 7.18 onwards.

## Technical details

- `PictureMemory`: raise `SMALL_BOX_BYTES` to about 2.2 GB; new `release(0)` call from `PlayerActivity`/`BackupPlayerActivity`/`PlayerStageActivity` open. `MainActivity.releaseLists()` is not called there.
- `PlayerApplication.noteMemoryWarning`: also save `Debug.MemoryInfo` summary stats (java-heap, native-heap, graphics); `ExitReport.details` appends them. No server change: it travels in the existing `report` action text.
- `StreamRecovery.bufferBytes`: lower cap when `PictureMemory` says small box. Buffer durations, stall timings and back-off numbers are unchanged, so desktop `stream-recovery.cjs` stays in step.
- New `NetworkWait` (ConnectivityManager default-network callback, validated internet): pauses `reopenStream`/`LiveReconnect` counters while offline and fires one reopen on return. Catch-up keeps its own recovery path.
- New `PlaybackProblem` classifier (pure Java, tested): inputs are the offline flag, HTTP status from Media3 `HttpDataSource.InvalidResponseCodeException` (401/403 login, 404/5xx item down), connect/timeout exceptions, libVLC end-with-no-picture. Output is a message id; text passes through `SafeError`.
- New `PlaybackFailedPanel` overlay shared by both player activities, replacing the final toasts + `finish()` at `BackupPlayerActivity` ~line 694 and `PlayerActivity` catch-up give-up; uses existing `ChannelSwap`, Report a problem and resume position. `ChannelHealth` "failed" reports still fire as now.
- Carry-on offer: read existing `np_*` now-playing prefs in `lastSystemExit()` when the closure was on screen; filter through the same adult check Recently watched uses; open through the normal playback path (StreamClaim included).
- Version: versionCode 529 / 7.18; new `bm-player/` build row with package `uk.bmsupport.player`; upload file first, then switch the row.
- AGENTS.md: add one line each to the playback rules for "final failure keeps the player open" and "offline waits, never spends retries".

## Optional ideas (not included)

- The same stay-open panel and messages on Windows and Mac.
- Larger text and stronger remote highlight (the fourth suggestion).
