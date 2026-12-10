# BM Support File Manager (Amazon): come back automatically and open the right folder

## What you asked for
1. After Total Commander or X-plore is installed from the Amazon Appstore, return to BM Support File Manager without the customer finding their own way back.
2. When the customer presses the Open button, Total Commander or X-plore should open straight at the folder holding the file, not at its home screen.

## What the app does today (checked in the Amazon 2.9 code)
- "Get Total Commander" / "Get X-plore" open the Appstore listing. Nothing happens until the customer comes back themselves; only then does the app notice the new file manager and carry on.
- "Open Total Commander" / "Open X-plore" only starts that app at its home screen. The customer has to browse to Download › BM File Manager by hand, following the written instructions.

## Plan

### 1. Return after the file manager is installed
- While the Appstore is open from one of the two Get buttons, BM Support File Manager watches for Total Commander or X-plore finishing its install (only those two apps, nothing else).
- As soon as one is installed, BM Support File Manager re-opens itself over the Appstore and carries on with the file the customer was opening.
- Limit to be honest about: newer Fire TV models (Fire OS 8) stop an app re-opening itself while another app (the Appstore) is on screen. Re-opening and coming to the front are the same thing to the Fire TV, so there is no way around that block. On those, the app cannot re-open by itself, so the fallback is: the moment the customer presses Back or Home and reopens it, it carries on with the file immediately, with no extra questions. The Get dialog wording will say "it returns here when the install finishes; if it doesn't, press Back".
- No new permissions, and it only watches while the customer is in that Get step.

### 2. Open the file manager at the saved folder
- The Open button asks Total Commander or X-plore to open Download › BM File Manager directly, so the file is on screen straight away.
- First step of the build is confirming which folder-opening request each app really accepts (they differ, and it depends on the app version). The button tries those in order and, if the app refuses them all, opens it normally as it does today with the written folder instructions still shown, so it can never be worse than now.
- Files saved in the app's private storage (older "My downloads" saves) cannot be reached by other apps on newer Fire TVs; for those the app keeps the current instructions. Website downloads and Wi-Fi transfers already save to Download › BM File Manager, which is the folder this covers.

### 3. Release
- Amazon version 3.0, signed with the permanent BM key, still with no install permission and no installer code, so Amazon's rules are unchanged.
- The signed file is handed to you for upload to the Amazon Appstore (not put on the website).
- Website Install Guides wording for the file-manager route updated to match ("it opens at the folder for you").

## What I cannot check from here
I have no Fire TV to press the buttons on. Tests cover the app's decisions (which app, which folder, fallback), but the automatic return and the folder opening need a quick try on your Fire TV after you install 3.0. If either file manager ignores the folder request on your device, tell me which and I adjust.

## Technical details
- `tv-downloader/app/src/amazon/java/uk/bmsupport/downloader/MainActivity.java`: register a runtime `ACTION_PACKAGE_ADDED` receiver (data scheme `package`) when `openAppstore` runs, filter to `OpenWithApps.TOTAL_COMMANDER` / `X_PLORE`, unregister on match, `onDestroy`, or cancel. On match start `MainActivity` with `FLAG_ACTIVITY_REORDER_TO_FRONT | NEW_TASK`; the existing `onResume` `pendingOpen` path continues the hand-off. Background activity start is blocked on API 29+, so `onResume` stays the guaranteed path.
- `OpenWithApps.java`: add pure helper returning ordered folder-open intent specs per package (e.g. explicit-package `ACTION_VIEW` with `resource/folder`, then `vnd.android.document/directory` on the external-storage documents URI for `primary:Download/BM File Manager`), validated against each app's exported activities via `resolveActivity` before use; `launch(pkg)` remains the last fallback. No `file://` exposure workaround that weakens StrictMode.
- `openSavedApp`: pick folder from the file's parent; only use folder-open for the shared Download folder.
- Tests in `OpenWithAppsTest.java`: intent order per package, unsupported package rejected, private-storage file falls back to instructions.
- `build.gradle`: amazon `versionCode 14`, `versionName "3.0"`; Google flavor untouched.
- Update `tv-downloader/AGENTS.md` (auto-return and folder-open rule) and the file-manager wording in `src/lib/file-manager-route.ts` / `DirectInstallSteps.tsx`.
