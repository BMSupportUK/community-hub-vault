# File Commander route for Fire TV installs

Adds one more way to get BM Direct Install onto a Fire TV, for when Downloader is blocked. It goes last in the Direct Install wizard's step 2, after Downloader. It stays hidden until you switch it on in Owner Tools, once Amazon has approved BM Support File Manager.

BM Support File Manager itself does not change. It still installs nothing and has no links or mentions of File Commander.

## Customer steps (one at a time, each ticked before the next)
1. Get BM Support File Manager: an "Open on Amazon" button, plus a note for phone or computer users to choose their Fire TV under "Deliver to".
2. Get File Commander: the same kind of button for File Commander's Amazon page.
3. Send the app to the Device: in BM Support File Manager's BM Support download, enter their personal 24-hour link. The file saves to Download/BM File Manager.
4. Allow File Commander to install apps: Fire TV Settings › My Fire TV › Developer options › Install unknown apps › File Commander › On.
5. Install with File Commander: open Download/BM File Manager, choose the BM Direct Install file, then Install.
6. Sign in on the Device: the existing PIN step, unchanged.

## Owner Tools
- A "File Commander route" on/off switch, off to start with.
- Boxes for the two Amazon listing addresses. The route stays hidden while either one is empty.

## Technical details
- `DirectInstallSteps.tsx`: add a new `filemanager` sender, last in the list, shown only when the app setting `file_manager_route_enabled` is on and both `amazon_file_manager_url` and `amazon_file_commander_url` are set.
- The personal link comes from the existing `createDirectInstallLink`, as an `https://bmsupport.uk/api/public/a/:token`-compatible app-transfer link, so the Amazon File Manager accepts it. Check the File Manager's link check accepts it, and if not add the link through the existing app-transfer path.
- `direct-install-navigation.ts`: count the parts for this sender. Step access still comes only from run reports. The install step ticks when the Device signs in, as it does now.
- `admin-installer-progress.ts`: name the File Commander route's stages.
- Add tests next to the existing navigation and progress tests.
- Add a rule to `src/components/app/AGENTS.md`: the File Commander route goes last, and the File Manager build stays install-free.
- No changes to `tv-downloader/`.

## Optional ideas
- Later, a BM Support Installer button that opens the Amazon listing on the Fire TV over ADB (`amzn://apps/android?asin=`).
