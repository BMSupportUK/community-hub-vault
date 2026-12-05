# Fix: "Still watching?" must appear over the programme, not after kicking you out

## What should happen (Android BM Player)
1. After 3 hours with no button press, the "Still watching?" box appears on top of whatever is playing. The programme keeps playing behind it.
2. Continue viewing: the box closes and you stay exactly where you were, same channel, same screen.
3. Close app, or no answer within 1 minute: only then does the app close and go to the device home screen.

Right now the playing screen closes first and you are dropped back, and only then does the question appear.

## Steps
1. Confirm the cause first. The likely cause: BM Player's backup playback screen closes itself whenever anything covers it, and some phones count the question box as covering it. The question is then shown on the screen underneath. I'll check this and the main playback screen on a phone-sized test.
2. Make both playback screens (main and backup) stay open while the question box is showing. They must still close normally when you press Back, change channel or the app closes.
3. Show the question box on the screen that is playing, never on the one underneath.
4. Leave the 3-hour timer, the 1-minute answer time and the "Close app" button as they are.
5. Add a test that holds the question over a playing screen and checks nothing closes until Continue viewing, Close app or the minute runs out.
6. Build a new Android BM Player version, upload it and make it the current download so phones and boxes update.

## Technical details
- `PlayerApplication.tick()` shows an AlertDialog on `foreground`; `BackupPlayerActivity.onPause()` calls `finish()` unless `isChangingConfigurations()`. Guard that with a flag set while the inactivity prompt is showing (e.g. `PlayerApplication.promptShowing()`), and ignore pause-to-finish for that case.
- Make sure `foreground` is cleared in `onActivityPaused`/`onActivityDestroyed` so the dialog never attaches to a closed or background activity.
- Check `PlayerActivity.onStart()` PIN check does not fire on returning from the dialog.
- Tests in `tv-player/app/src/test/...` beside `CloseAppTest`; existing `InactivityPolicyTest`/`InactivityWatchdogTest` stay unchanged.
- Bump versionCode/versionName, build with the permanent key, upload, update `app_builds`.
