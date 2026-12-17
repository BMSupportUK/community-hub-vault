# Release the latest BM Player on every device

## What goes out

One new version of each BM Player, carrying everything that is finished but not yet on anyone's device:

- **New episode alerts** for favourite series (grouped per series, View series, never over playback, no flood of old episodes).
- **Favourites come back after a reinstall** once the device is linked to the same customer again, including the two extra faults fixed after the review.
- **Series pages show the background picture like films**, keeping the poster if the picture fails.

| Device | Now | New version |
| --- | --- | --- |
| Android / Amazon | 7.01 | 7.02 |
| Windows | 0.4.168 | 0.4.169 |
| Mac | 0.1.155 | 0.1.156 |

Unchanged: the website PIN rules (Android/Amazon ask on a fresh install or reinstall, never on an update; Windows asks in its installer every time; Mac asks on first opening only). Updating customers are not asked for a PIN.

## Steps

1. **Android / Amazon 7.02**
   - Raise the version, build with the permanent BM key, run the full test suite.
   - Check the signature matches the permanent key so existing installs update in place.
   - Upload the file first, then make 7.02 the current version and retire 7.01.
   - Download it back from the live address and confirm it is identical to the checked file.
2. **Windows 0.4.169**
   - Raise the version, run the full Windows tests, build the installer.
   - Confirm the installer is complete and still asks for the PIN on every guided install.
   - Upload, make it current, download it back and confirm it is identical.
3. **Mac 0.1.156**
   - Raise the version, run the Mac tests, build the universal app for Apple Silicon and Intel, sign and zip it.
   - Upload, make it current, download it back and confirm it is identical.
4. **Records**
   - Mark the held items in the roadmap as released and save the changes.

## What customers see

- Android/Amazon boxes and phones are offered the update the next time BM Player opens.
- Windows and Mac customers get the new version from the download cards in Install Guides.

## What I cannot check

No physical box, Windows PC or Mac is available to me, so each version is checked by its tests, its signature and the live download, not by installing it on a real device.

## Separate from this release

The sleep-lock fix for the website is saved but still needs publishing to reach bmsupport.uk. It is not part of the BM Player versions; say if you want it published in the same go.

## Technical details

- Android: bump `versionCode` 512 → 513 and `versionName` 7.01 → 7.02 in `tv-player/app/build.gradle`; release build with the permanent key; upload APK and mapping under `bm-player/`; switch the `app_builds` row for `uk.bmsupport.player` (upload before switching, per `tv-player/app/AGENTS.md`).
- Windows: bump `windows-bm-player/package.json`; package with `@electron/packager` + NSIS; wait for makensis to exit, compare file size with its "Total size" line, run a 7-Zip test; upload before registering the Windows build row; served through the logged Windows endpoint.
- Mac: bump `mac-bm-player/package.json`; darwin arm64 + x64, llvm-lipo merge, rcodesign ad-hoc sign, `zip -y`; upload before registering the "BM Player for Mac" row; served through `/api/public/player-mac`.
- Confirm `episode-alerts.cjs` and `favourite-sync.cjs` are inside both desktop packages before uploading.
- No database schema change.
