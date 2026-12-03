# APK sender for Android and Fire TV

## What already exists
BM TV Enabler (phone and Windows) already does the hard part: it finds the TV on home Wi-Fi, connects over Wi-Fi debugging, and installs BM apps (BM Player, Remote Helper) straight onto the TV. BM Direct Install and the Downloader-code route also exist. So the "uploader" should be built on BM TV Enabler, not started from scratch.

## How it would work for the customer
1. On the TV: turn on Developer options and ADB/Wi-Fi debugging (Enabler already walks them through this).
2. On the phone or PC: open BM TV Enabler, enter PIN, pick the TV from the list.
3. Press "Send app": choose BM Player (or any app on our approved list). Enabler downloads it from bmsupport.uk and pushes it to the TV.
4. TV shows "Allow debugging" once; after that it installs with no Downloader, no codes, no USB.
5. Enabler confirms the app is installed and can open it on the TV.

## Build steps
1. Add a "Send app to TV" screen in BM TV Enabler listing approved apps from the website (BM Player first and ticked).
2. Reuse the existing TV install path (skip apps already installed, show progress).
3. Add an "Update" button that replaces older versions in place (same BM signing key).
4. Add an optional "Send my own APK" picker for staff only.
5. Log each send to the existing download log so staff see what was installed.
6. Release new Enabler versions for Android phone and Windows; publish downloads on Install Guides.

## Limits
- Not suitable for Google Play or Amazon Appstore (installing other apps over ADB is not allowed there) — distribute from our website only.
- Fire TV blocks installing to itself over ADB, so the sender must be a separate phone/PC on the same Wi-Fi.

## Technical details
- Extend `tv-enabler/` ADB SYNC install flow (push to /data/local/tmp, `pm install -r`), keeping phone/`tvremote` ADB clients identical.
- New public endpoint returning the approved app list with package names and versions; APKs via existing logged download routes.
- Same changes mirrored in `windows-tv-enabler/`.
