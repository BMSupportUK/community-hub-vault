# Christmas BM Player intro

## What I’ll build
- Create a roughly five-second, widescreen illustrated Christmas opening: the same kind of family-and-TV scene as the current intro, with a decorated tree, warm lights, gentle snowfall and festive music.
- Bundle both the normal and Christmas films in Android/Amazon BM Player and the shared Windows/Mac app.
- Use the Christmas film from 1 December through 25 December each year, based on the device’s local date; use the normal film at every other time, starting again automatically on Boxing Day.
- Keep the intro once per cold launch, offline-capable, with the existing playback/reminder behaviour unchanged.

## Verification and release
- Inspect the generated frames and finished video, including sound, duration and 16:9 dimensions.
- Add focused date-rule tests for 30 November, 1 December, Christmas Day and Boxing Day on Android and desktop.
- Run the related Android and desktop tests and check the packaged apps contain both films.
- Prepare and verify new signed/release downloads for Android/Amazon, Windows and Mac; do not switch the live downloads until the packages are verified.

## Technical notes
- Android selects `player_intro_christmas` or `player_intro` in `IntroActivity` through a small date helper; Gradle downloads both Lovable assets.
- Windows and Mac share one desktop date helper and select `player-intro-christmas.mp4` or `player-intro.mp4` in the existing opening renderer; both build scripts stage both assets.
