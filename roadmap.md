# Roadmap
- [x] Fixed the guided Windows BM Player installer skipping its website PIN on existing installations. Windows 0.4.168 asks on every guided run and refuses silent bypass; the live download is byte-identical to the checked package. First Windows/Mac cards now reveal steps without downloading; interaction and PIN tests pass. Physical Windows UI not exercised here.
- [ ] Stop Helper codes changing during activation: Windows/Mac Activator 1.0.4 opens Helper once, Helper 2.9 retains one code across resumes and ignores stale replies; build, test and make both downloads live. Physical Device verification remains unavailable.
- [x] BM Remote Control 1.3 uses the exact approved Helper icon, bundled in signed Helper 2.8. Both permanent signatures and embedded APK/icon bytes verified; four native tests pass; live Helper download is byte-identical. Physical Device installation not checked.
- [x] BM Remote Helper app icon: approved orange-ring badge with a headset-wearing support worker and "BM REMOTE HELPER" lettering, built into Helper 2.7 (versionCode 18), signed with the permanent BM key and verified byte-identical on the live download.
- [x] Matching Helper Activator icons: same headset-support-worker badge with "BM HELPER ACTIVATOR" lettering. Android Activator 1.0.1 (versionCode 2), Windows installer 1.0.1 and Mac universal ZIP 1.0.1 built, signed and uploaded; all three download routes serve the new builds. Website publication still needed before the new download pointers go live on bmsupport.uk, and the superseded Android/Mac/Windows assets should be deleted afterwards.
- [x] Make BM Player's BM Support File Manager install route explicitly Amazon Fire TV-only, with Amazon-only developer and unknown-app instructions; keep Downloader for Android/Google TV and leave any later Google Play route to its own guide. Desktop/phone guide checks and 20 focused checks pass; full regression: 1889 pass, 11 skipped, zero failures; final typecheck passes. Physical-device setup remains unverified; publish for live instructions.
- [x] Built signed Android Helper Activator 1.0.0 with verified Helper/Control/Accessibility activation and no PIN or ticket reporting. Added Windows/Mac clickable downloads and Android-only QR in ticket Remote setup; QR decodes correctly, browser APK bytes match the signed release, all ranged downloads pass, native tests and 1888 regression tests pass (11 skipped). Existing Installer unchanged; physical Device activation remains unverified. Publish website for customer access.
- [x] Customer ticket Remote setup has Helper Activator downloads for Windows/Mac, with original setup kept mounted and unchanged. Both browser downloads match released files; phone layout and range requests pass, 17 focused tests pass; full suite 1887 pass, 11 skip, zero failures. Android Activator is recommended before retiring Enabler, not built or removed in this request. Publish website for customer access.
- [x] Finish separate Helper Activator 1.0.0: Windows EXE and ad-hoc signed Intel/Apple Silicon Mac ZIP saved in Files. Seven workflow tests, both simulated screen journeys, archive integrity, universal architectures and signature hashes pass. Regression: 1884 pass, 11 skip, zero failures on successful rerun; initial SQL-test timeout was load-related. Existing Installer unchanged. Physical Windows/Mac/TV activation remains unverified without devices.
- [x] Add staff/admin/management TV-code connections, with direct sessions limited to the claiming staff member and the admin overview kept separate. Twenty-six focused tests and isolated staff/admin/moderator/code-claim browser checks pass; full regression: 1877 pass, 11 skipped, zero failures after correcting two outdated test setups (no payment behaviour changed). The full app stopped the temporary account at its existing 2FA verification. Publish the website for live navigation.
- [x] Release BM Remote Helper 2.6 (17): full remote-control setup before a code, no screen-share-only skip, four native checks pass, permanent signature matches, and the live download is byte-identical. Physical Android/Fire TV setup remains unverified without a device.
- [x] Registration is BM Support only: remove Fan Zone copy and site-choice question, retain referrals and connection checks; desktop/phone browser checks pass without creating an account.
- [x] Removed Alt-Tab checking picture; old access replies cannot uncover private pages on a newer return. Four affected tests and isolated browser checks pass for delayed open/locked returns, overlaps and failed reads. Read the shared authenticated layout (all portal/admin/customer pages), actual lock, live-session concealment, manual lock entry, admin-switch exception, root cold-load cover, auth refocus, customer portal/expiry gates and access server/RPC definitions; no other return splash path found. Full signed-in session not exercised; only a plain empty cover remains during an unconfirmed return.
- [x] Website shift audio remembers each user/slot/phase/time across tab refreshes; eight affected tests pass and an isolated real-component browser check confirms warning/end audio stay silent after reload while the question and Sign out confirmation remain unchanged. Actual signed-in shift not exercised; blocked storage can only retain the in-memory fallback.
- [x] Prepare Christmas snow-and-lights concept images for staff/customer portal homes and a phone view; inspected all three images. Concept layouts/details are illustrative, not exact screenshots. Website unchanged.
- [x] Apply approved December-only snow/lights inside both portal homes without changing pictures/layout or other pages. Eleven calendar/motion tests pass; isolated desktop/phone browser checks verify click-through, pause/resume, reduced motion, hidden state, January return and cleanup. Build OK. Full signed-in portal check stops at required owner 2FA; publish for the live site.
- [x] Prevent home/protected content flashing before the lock on browser return: synchronous pagehide/hidden concealment, delayed locked and unlocked return checks, and preserved live-session behaviour. Twenty-one focused tests pass and build OK.
- [x] Staff Access requests rail and gate chat enabled; membership decisions restricted to admin/management in the page and live policies. Fourteen focused tests pass; browser check stops at required owner 2FA. Publish for live navigation.
- [x] Security gate uses its own open-shift staff roster, not Talk presence; four targeted tests pass and build OK. Live data confirms two open shifts. Signed-in browser check stops at the owner's required 2FA, not bypassed; publication required for the live site.
- [x] Update install-guide permission instructions for newer Android per-app settings, older Android and Fire TV, including copied no-account customer instructions. Shared help browser-checked for both methods; 19 related tests pass, build OK. Physical-device permission screens not checked.
- [x] Replace no-account customer BM Direct Install link creation with independent 24-hour direct BM Player downloads, preserving support and historical codes; focused issuance, expiry and guide tests pass. Dashboard viewing is blocked by owner 2FA; physical-device install not checked.
- [x] Android/Amazon install guide shows named already-linked Devices for the current profile and ready-to-watch wording only with a current subscription; refreshes every five seconds and retains another-Device setup. Thirteen focused tests pass and build OK; browser verification stopped at the owner's required 2FA.
- [x] Fix BM Player download completion reporting before final response bytes, automatically open installation instructions on completion, and explain the explicit Device installation confirmation; focused tests cover final-byte ordering and both guide routes.
- [x] BM Player | Android or Amazon guide rebuilt (owner, 2026-12-13): only Downloader and BM Support File Manager, each downloading BM Player itself with a personal 24-hour code; installer app, PINs and website codes removed from the guide.
- [x] Apply expired-subscription manual-order date defaults to both account-selection paths; nine tests pass for UK boundaries, overnight saves and deliberate overrides. Existing orders and subscription/payment records untouched; signed-in page verification requires owner access.
- [x] Checkout switched to Square card only (owner, 2026-12-11): built-in card form on the secure order and VPN payment pages, no Pay by bank or Stripe for customers, Shop order option 1 reads "Card", staff pickers drop Stripe, Pay by bank provider box hidden. Switches are `STRIPE_CHECKOUT_ENABLED` / `PAY_BY_BANK_ENABLED`. 20 focused tests pass, build OK, sample order page checked at desktop and phone sizes.
- [ ] Square-only follow-up (parked when the owner chose to wrap up to save credits): (1) confirm an unpaid staff-made order that was set to Stripe can be charged on the Square form — `guardAgainstDoublePayment` still applies the manual method lock; (2) load the real card form on a real unpaid ordinary order and a VPN payment (Square is live, so only a real card can test a charge); (3) check a staff-made bank transfer order still shows the account details now its Pay by bank box is off.
- [x] Repair checkout submission state across secure orders and VPN checkout: manual restrictions kept separate, unresolved attempts restored, alternative switches/invoices guarded; 47 tests pass and password-gated desktop/phone journeys verified with controlled responses and no live charges.
- [x] Put Total Commander/X-plore unknown-app permission before sending BM Direct Install to the Device in the File Manager route.
- [x] Keep Total Commander/X-plore unknown-app setup before PIN sign-in and prevent download reports from skipping those instructions.
- [x] Make Amazon Appstore search the primary BM Support File Manager instruction, retain its Amazon listing button underneath as backup, and remove the APK download link from the customer guide.
- [x] Prepare and upload signed Amazon File Manager 2.9 (13), verify byte-identical readback and permanent signature, and update the website download; 27 native and 17 focused guide tests pass. Website publication requested; Amazon store submission and physical-device checks remain external.
- [x] Activate BM Support File Manager in website Install Guides: enabled setting and Amazon listing links saved and read back.
- [x] Fix Amazon File Manager's File Commander loop and prepare signed 2.8 (12): installed Total Commander/X-plore fallback and refused-URI recovery, explicit package visibility, 24 native tests and 17 focused website tests pass; signed download byte-identical. Direct Install guide offers the update and Total Commander instructions; existing settings and Google installs unchanged.
- [ ] Amazon File Manager 2.8 store submission and physical Fire TV handoff check: needs Amazon console submission and the user's device; existing Amazon installs remain unchanged until updated.
- [x] Review monitoring payment findings: missing checkout helper already repaired; restore GoCardless in admin provider choices with existing setup safeguards, retaining Stripe and Wise.
- [x] Fix checkout's removed payment-helper import and update its payment-choice tests; choosing Card no longer disables the bank tab.
- [x] Let checkout customers swap between Pay by bank and Card until card submission or bank approval, with server-side duplicate-payment protection.
- [x] Removed the PC/Mac Wise QR at the owner's request: Pay by bank opens Wise's Easy bank transfer page in a new tab on every device again, as in the £1-tested version.
- [ ] Parked by the owner (resume only when asked): open the customer's own banking app without a Wise page. Wise cannot; GoCardless can via its own bank picker plus bank-authorisation link/QR, but the live account returned 403 on the restricted call, matching the paid "Fully custom checkout" add-on requirement. A real £1 demo must pass before any switch.
- [x] Added Wise Pay by bank phone handoff for PC/Mac checkouts: customer scans an order-specific Wise QR code and approves in their banking app while the computer order refreshes. Real secure-checkout browser checks passed on desktop and Android-phone layouts; the QR contains no checkout credentials. Live £1 drafts confirmed Wise discards redirectUrl, returnUrl, redirectUri and successUrl, so automatic return cannot be promised; the original checkout stays open and polls. Temporary order and Wise links were cancelled and removed.
- [x] Check Wise Open Banking link support: owner confirms Easy bank transfer is available and domestic/international transfers are deselected; official personal-token documentation does not support automatic payment-link creation.
- [x] Wise Easy bank transfer links are created automatically per order (order number as reference, Easy bank transfer only) and re-read to mark that order paid; create/reuse/replace/cancel verified against the real Wise account with cancelled £1 test links. Switch is on the admin Stripe tab.
- [x] Real £1 demo order FA02C9FE paid through its Wise link and was automatically marked paid with a matching wise_pay payment record; the owner then cancelled the demo order. GoCardless remains paused in checkout.
- [x] Released BM Player 6.97 (508): a player left open on a sleeping/background box closes silently at the inactivity deadline instead of opening home (which woke the box and switched the TV's HDMI input). A background unlink no longer brings the app forward either. 490 tests pass; live download verified. Physical-device check unavailable.
- [x] Released the Christmas BM Player intro with “Merry Christmas from our family to yours.” on Android/Amazon 6.95 (506), Windows 0.4.166 and Mac 0.1.154; it plays every year from 1 through 25 December, then automatically restores the normal intro on Boxing Day. All 486 Android and 277 desktop tests pass; signatures, package integrity and exact bundled video verified, and all three live downloads match the checked files byte for byte. Physical-device checking unavailable.
- [x] Build, verify and release signed BM Player 6.94 (505) for Amazon/Android with the restored original EPG preview layout: all 481 tests pass, permanent BM signature/package/version/ZIP verified, public updater reports 6.94, and both public and Device-install downloads match the signed APK byte for byte. It is the only current build and first in the Device-install list; physical-device checking unavailable.
- [x] Restore the pre-6.93 Amazon/Android EPG preview layout; original MainActivity restored exactly, preserving 6.92 guide-information and inactivity fixes. Native header/navigation/stability checks pass; not rebuilt or released to devices, physical-device verification unavailable.
- [x] Release prepared BM Player 6.93 (504) for Amazon and Android: uploaded signed APK before switching current build; bmsupport.uk updater returns 6.93 and live download matches the verified SHA-256 byte for byte. Physical-device checks remain unavailable.
- [x] Prepare signed BM Player 6.93 (504) shared APK for Amazon and Android: all 481 native tests pass; permanent BM signer, package/version, ARM architectures and byte-identical asset readback verified. APK retained with release notes and private R8 mapping; live updater remains 6.92. Physical-device checking unavailable (no connected device).
- [x] Move Amazon/Android EPG to the left of a separate right preview sidebar; phone Guide tab keeps its preview visible. Native guide/navigation checks pass; app update not released and physical-device checking unavailable (no connected device).
- [x] "Send installer to TV" in BM TV Enabler (phone + Windows source) and a "Get the installer on your TV" tab in Install Guides.
- [x] Phone BM TV Enabler 1.73 built, signed with the permanent BM key and live as the current download.
- [ ] Package and release Windows TV Enabler with Send installer (needs Electron/NSIS packaging run).
- [ ] Test Send installer on a real Fire TV / Google TV; no device connected here.
- [x] Separate Knoxy's already-recorded November panel renewal into Awaiting payment, away from Awaiting customer instructions; nine tests pass and live record confirms already renewed/unpaid. No new button or payment/subscription changes. Dashboard visual check stops at required owner 2FA; website publication needed.
- [x] Correct outstanding manual-order email lookup to include the explicitly linked manual customer's saved contact; renewal reminder replies default to support@bmsupport.uk.
- [x] Secure renewal cancellation button added: signed order-bound link, explicit confirmation, atomic pending/unpaid checks and active-payment/invoice protection. Eighteen tests pass; real pending page checked and temporary zero-value order cancelled/read back through phone UI then removed. Real customer orders remain pending; publish and new emails needed because sent emails cannot change.
- [ ] Build and verify Amazon-only 2.3 BM Support link downloads, preserving local Wi-Fi transfer and Google behavior; deliver signed APK and updated store wording.
- [x] Fixed app-transfer progress: APK responses stream without buffering, retain Fire TV HEAD/Range support, and record real live, completed and resumed byte counts. Five route tests plus related suites pass; preview build OK. Physical Fire TV verification remains unavailable.
- [x] File Manager 2.1: user chose an Amazon build without Install or the install permission; Google retains user-confirmed installs.
- [x] Replace arbitrary-link downloads with PIN-protected two-way local Wi-Fi transfer; update app, privacy and store wording.
- [x] Build and verify separate Amazon file-sharing-only and Google full 2.1 artifacts; update their store wording. Twenty tests pass; Amazon packaged permissions/bytecode and both signatures checked.
- [ ] Run Amazon 2.1 on a physical Fire TV and capture replacement store screenshots; blocked because no device is connected.
- [x] Released Windows 0.4.165 / Mac 0.1.153: off VPN pill connects to the best server straight away; server changes while connected drop the old tunnel first. 266 desktop tests pass. Live downloads verified byte-identical.
- [x] Windows 0.4.164 hit the same Single switch refusal as Amazon. Added a switch-only database path (switch_player_vpn_here) used only by "Switch VPN here" on players and website: Single moves its one VPN from whichever linked device holds it, even when the request omits the source; routine box VPN checks still never take it. Live rollback test on DaneJ: routine check refused, switch moved Windows→Fire TV→Windows, one holder each time. DaneJ VPN now on Windows (off). 20 VPN tests pass. Website publish requested.
- [x] Reproduced Amazon 6.90’s exact transfer refusal through real published HTTP requests with isolated test players. Published handler discards both source_device_id and connection_number: valid source/number and invalid source/999 all reach the no-argument database path. Direct database call works. Current preview forwards both fields: real transfers both directions read back exactly one assigned device; invalid connection 999 is rejected. Preview build OK. All synthetic credentials, VPN rows and devices removed; DaneJ’s VPN left on Android TV, off.
- [x] User approved website publication; requested deployment to bmsupport.uk, including the corrected transfer forwarding. Added two passing route-level regression tests and credential-free transfer diagnostics. Cleaned all post-publication test fixtures.
- [ ] Confirm deployment completion and repeat real published transfer/readback checks; blocked by the external publication finishing. Latest live probe still used the older no-argument handler and new diagnostics were not present. No new player build is required for Amazon 6.90.
- [x] Built and released Android/Amazon 6.90 (501), Windows 0.4.164 and universal Mac 0.1.152 with direct Single “Switch VPN here” confirmation and older website response support. All 481 Android and 283 desktop/transfer tests pass; protected full renderer checked at 1280×720 and 740×360 on both desktop platforms, with no numbered picker or runtime errors. Permanent Android signing key, private mapping, Windows NSIS exact size/extracted code, Mac packaged code/asar integrity/universal architectures/32 signature code-hash slices/14 symlinks verified. All live updater versions and downloaded installer bytes verified; previous releases retained, customer VPN purchases/assignments untouched. Physical-player transfers remain unverified without connected devices.
- [x] Corrected Single VPN switching on Android/shared Windows-Mac: direct “Switch VPN here” confirmation instead of a numbered assignment picker; older website device replies retain the existing source, and surplus saved connections stay hidden. 36 transfer/allowance tests and 7 Android tests pass; native code compiled. Controlled desktop screens verified at 1280×720 and 740×360. No purchases/assignments changed; new installers not released, physical-device transfer unavailable.
- [x] Live Android/Amazon 6.89, Windows 0.4.163 and Mac 0.1.151 updater/download endpoints verified against every byte of the signed/checked installers; previous releases retained, no customer VPN purchases or assignments changed.
- [x] Built and released Android/Amazon 6.89 (500), Windows 0.4.163 and universal Mac 0.1.151 with Single's one-VPN transfer controls. 478 Android and 269 desktop tests passed; 34 final VPN checks passed. Protected Windows/Mac full screens show exactly one Single VPN option and transfer with controlled data at 1280×720 and 740×360; protected coordinator checks preserve expiry without repurchase. Permanent Android signer, private R8 mapping, exact NSIS size/extracted code, Mac archive/version integrity, 32 signature code-hash slices and 14 symlinks verified; all three uploads byte-identical on readback. Website columns remain website-only. No physical-player transfer verification.
- [x] Confirmed Single means exactly one purchased VPN transferable between linked devices, never three purchases; the three-slot browser screenshot used Triple Room sample data, not DaneJ's account.
- [x] Moved website VPN assignments/transfers into Link Device’s third column; removed duplicate device-card VPN controls. Isolated UI checked at 1440/886/390 widths with confirmation flow and no horizontal overflow; 18 existing assignment tests pass. Live signed-in account flow remains blocked by owner 2FA; no account data or player changes.
- [x] DaneJ Single VPN now assigned only to Android TV as connection 1 (off); removed phone/Fire TV assignments, retained all 3 saved provider accounts and purchase history. Live read verified slots=1 and assigned_count=1. Added DB assignment allowance guard and player on-command assignment check; 23 focused tests pass and preview build OK.
- [x] Single-rule audit read website Link Device labels/transfers, Android chooser, shared Windows/Mac chooser/tunnel commands, box provisioning, admin allocation/overview, purchase quote/completion and database assignment/sync/payment triggers. Shared guards prevent surplus provider-login assignments; no background job assigns devices. Owner UI remains unverified behind required 2FA.
- [x] Added persistent numbered purchased VPN connections and independent Multi/Triple Room device assignment controls on website and Android/shared Windows-Mac code. Applied and verified live schema: all 3 VPN accounts numbered; privileged-only assignment. 46 focused tests pass, including real PostgreSQL-compatible 2/3-slot, stable-number, expiry, ownership and isolated-transfer checks; simulated desktop chooser/assignment checked at 1280×720 and 740×360. Website preview build OK; no installers rebuilt/released.
- [ ] Verify numbered VPN assignments through the signed-in website and physical players; website blocked by required owner 2FA, physical players unavailable. Android build/tests are now complete.
- [x] Remove VPN buying from the website guide; show in-player purchase advice only.
- [x] Add purchased-VPN assignment/status and confirmed switching to website Link Device and Android/Amazon/phone/shared Windows-Mac player code; service-only atomic transfer preserves purchase/expiry and current owner.
- [x] Transfer validation: 39 focused tests pass; live rollback-only SQL checks owner rejection, transfer both directions, old assignment removal, off state, unchanged expiry and stale-source rejection. Styled desktop chooser/connected flows checked at 1280×720 and 740×360; preview build OK. Installers not rebuilt/released (not requested).
- [ ] Verify website Link Device transfer through the signed-in UI; blocked by required owner 2FA challenge, not bypassed.
- [x] Ran Android VPN/native regression tests and compiled the signed release; all 478 tests passed. Physical-player transfers remain unverified in the task above because no device is connected.
- [x] Cleaned old installer storage: removed 941 superseded files (88.96 GB), retaining five newest per platform/app family, all current builds, required direct-link targets and private mappings. Sixty files remain (52 installers plus 8 mappings); all 13 current build records have files, no available record is missing its file, and all nine public download endpoints returned HTTP 200.
- [x] Released Android/Amazon 6.88 (499), Windows 0.4.162 and Mac 0.1.150: films/series start on Stretch with a Picture button (Stretch/Fit/Zoom, remembered per device). Android tests and 255 desktop tests pass; same Android key; live downloads byte-identical. Not seen on a real device.
- [x] Released Android/Amazon 6.87 (498), Windows 0.4.161 and universal Mac 0.1.149 with visible movie backgrounds and uncropped full-screen movies/episodes. 477 Android and 259 desktop tests pass; Android permanent signer matches, R8 mapping stored privately, Windows 812-file installer and exact NSIS size checked, Mac zip/symlinks/universal binary/integrity/ad-hoc signing checked. Packaged desktop artwork and playback/return checks pass at 1280×720 and 740×360. All three live downloads byte-identical; Android updater offers 6.87. Physical-device playback remains unverified.
- [x] Movies/episodes keep their complete picture: desktop main/backup/reconnect paths force fit, Mac/Windows backup black-bar zoom removed, desktop playback enters full screen and restores previous window mode on Back. Android keeps Fit, removes dormant crop code and refits backup surfaces on size changes. 259 desktop tests pass; sample movie/episode playback and return checked at 1280×720 and 740×360. Native Android compilation/physical playback unavailable without SDK; no new installers released.
- [x] Correct movie detail backgrounds: Android/Amazon movie-only text containers are transparent instead of covering the image; shared Windows/Mac artwork is visible and retains the poster on backdrop failure. Desktop open/return and failed-image checks pass at 1280×720 and 740×360; 252 desktop tests pass. Android compilation/physical checks unavailable without the SDK; installers not rebuilt or released.
- [x] Released Android/Amazon 6.77 (488), Windows 0.4.156 and Mac 0.1.144 with the buffering-recovery fix and the written-out date-row filter for Today's Live Events. 471 Android and 252 desktop tests pass; permanent Android signer, Windows 812-file installer test and Mac zip/asar integrity checked; all three live downloads are byte-identical to the checked builds. Physical-device playback unverified. Mac backup engine has no bundled ffmpeg (missing since earlier releases).
- [x] Fix buffering indicators that remain visible after playback recovers on Android/Amazon, Windows and Mac; actual clock, decoded-frame and decoded-audio progress now clear stale engine/reconnect states. All 470 Android/Amazon and 251 Windows/Mac tests pass; preview build OK. No installers were rebuilt or released, and physical-device playback remains unverified.
- [x] Released Android/Amazon 6.74 (485), Windows 0.4.153 and universal Mac 0.1.141 with clean Today’s Live Events titles and No Event Scheduled slots. All 467 native and 247 desktop tests pass; permanent Android signer/private R8 mapping, Windows installer size/archive/extracted modules and Mac zip/symlinks/asar integrity/32 signed architecture slices verified. Actual protected desktop packages pass controlled-data guide/keyboard-preview checks at 1280×720 and 740×360; all three live downloads are byte-identical to the checked packages. Physical-player playback remains unverified (no connected devices).
- [x] Released Android/Amazon 6.73 (484), Windows 0.4.152 and universal ad-hoc signed Mac 0.1.140 with the plain Radio station list. All 462 native and 243 desktop tests pass; permanent Android signer, private R8 mapping, 811-file NSIS integrity/size, Mac ZIP/header and 32 signature slices verified. Protected packaged desktop screens pass Radio/preview/full-screen return/search at 1280×720 and 740×360 with controlled station data. All three live download endpoints return the exact verified bytes. Physical-device playback remains unavailable.
- [x] Removed Radio category controls and labels on Android/Amazon and shared Windows/Mac. Nine desktop Radio tests pass; controlled-data browser checks at 1280×720 and 740×360 verify the plain list, selection, return and search. Native tests blocked by missing Android SDK; physical playback unverified. Installer releases not requested; current downloads unchanged.
- [x] Released Windows 0.4.151 and universal ad-hoc signed Mac 0.1.139 with the pending Radio category-only list and station pill beside ON AIR. All 243 desktop tests pass; 1280×720 and 740×360 visual checks pass. NSIS size/811-file archive check, Mac ZIP/header integrity and 32 Mach-O signature slice hashes verified. Public downloads match the checked files byte for byte (Windows SHA-256 3ea211e50188e01dcf57ea73792c4236904f93b7e508dc5e99d8b116e33b76ab; Mac 64f08bce13507a7c24093fe9bbad19943313303e7f62a7ea7c0e3fa8d53bf888). Physical-device playback and Apple-native signature verification remain unavailable; Android/Amazon downloads unchanged.
- [x] Released signed Android/Amazon 6.69 (480) with the persistent full-screen radio station name. All 462 native tests pass; permanent signer, packaged caption/artwork and absence of Google verification snippet confirmed. Live updater returns 6.69 and public APK matches the signed build (51,522,041 bytes; SHA-256 983e53efe1840e1d4d5ffe330a6b20f1f825ce35575faaf0d41d20db0d2a13d9). Private R8 mapping retained and uploaded to the private app-builds bucket; Windows/Mac releases unchanged. Physical-device playback remains unverified.
- [x] Add the currently playing station name over full-screen Radio artwork on Android/Amazon and shared Windows/Mac; keep it visible when playback controls hide. All 462 native and 236 desktop tests pass; controlled-data browser checks at 1280×720 and 740×360 show the updated station with controls hidden. New app releases not requested; physical-device playback unavailable.
- [x] Released signed Android/Amazon 6.68 (479) with the larger Radio preview and restored artwork after full screen; all 462 tests pass, permanent signer and exact packaged artwork verified, live updater returns 6.68 and public APK matches SHA-256 d3bc88c5865016140eff3abed415cb740b7466e9cfc5dd004a6838801f1f7e81. Private R8 map retained; Windows/Mac have no pending changes. Physical-device playback remains unverified.
- [x] Fix Android/Amazon Radio preview sizing and restore the studio artwork after returning from full screen by preserving the audio-only handoff state. The preview now uses 60% of the browser width with a widescreen frame; all 462 native tests pass. Release only if requested; physical-device playback remains unverified.
- [x] Published the portal and released the Radio pill/modern studio artwork as signed Android/Amazon 6.67 (478), Windows 0.4.150 and Mac 0.1.138. Android signer matches 6.66; 242 desktop tests pass; Windows installer passes its 815-file integrity test; Mac ad-hoc signature, application integrity and zip pass. Every public download is byte-identical to its checked build. Physical-device playback remains unverified.
- [x] Added 📻 Radio to the existing home row on Android/Amazon, Windows and Mac; its station/category browser retains preview/full-screen playback without an EPG grid, and radio is excluded from TV guide rows, drawers and preloading. Replaced the artwork with a photo-real modern broadcast studio (microphone, headphones, computers and mixer; no record player/turntable/vinyl). 461 native and 236 desktop tests pass; desktop browser checks at 886/1280 widths confirm one home row, visible artwork and no EPG controls. App updates not rebuilt/released; physical-device playback remains unverified.
- [x] Fix radio streams stopping during preview and losing audio on full screen across Android, Amazon, Windows and Mac; audio-only recovery no longer waits for video frames, full-screen fallback no longer mutes indefinitely, and the new DJ studio illustration shows in preview and full screen. 460 native and 234 desktop tests pass, including artwork rendering and genuine network-stall recovery. App updates not rebuilt/released; physical-device radio playback remains unverified.
- [x] Require password plus fresh authenticator 2FA whenever Admin, Staff or Moderators unlock a locked screen; Management is the only exempt staff role. Server role/fresh-factor checks and 20 focused tests pass; all 1656 website tests pass. Real Staff browser testing rejected a wrong code and unlocked with a real authenticator code; real Management browser testing unlocked with password only and no authenticator prompt.
- [x] Owner Tools side-rail ordering: staff Referrals now appears immediately after Sports guides; its saved key matches the live rail item and all five focused ordering tests pass.
- [x] Customer portal: Shop and Download App & Install guides moved out of the header into the side rail, straight under Home, for customers and staff-on-customer-profiles; header keeps Home/Settings/portal controls. Rail grouping and the Owner Tools rail editor offer both new entries; new rail-order test added. Typecheck clean, 1646 website tests pass, preview build OK, and the served code confirms the rail has both entries while the header no longer emits them. Signed-in visual check blocked: the test account's session carries no two-factor assurance claim, which must not be bypassed. Publish required for the live site.
- [x] Show Shop referral balance above the Welcome/Shop/My Orders tabs for customers and every staff role, including £0.00. Owner balance confirmed as zero; no balances changed. Five referral tests pass and preview build OK. Signed-in visual verification blocked by the owner's required 2FA challenge; no security bypass used.
- [x] Released signed BM Player 6.66 (477) for Android and Amazon with full movie descriptions. Android/Amazon movie-page tests: 3 passed. Signature matches 6.65; live update metadata returns 6.66 and its APK matches the built checksum exactly. Website publication requested for bmsupport.uk. Physical-device checks unavailable (no ADB devices connected).
- [x] Full movie descriptions share matching provider-field fallbacks on Android/Amazon and Windows/Mac, with no 2000-character cap; loading/missing states and remote-accessible native plot added. 456 native tests pass including actual Android SDK34/Amazon-compatible SDK28 movie-page, full text and Back-to-posters checks; 228 desktop tests and 1643 website tests pass. Controlled-data desktop browser checks pass at 1280x1800 and 740x360 (complete 5819-character ending, scroll, Play/Resume, Back). App installers not rebuilt/released; physical tests unavailable (no ADB devices connected). Poster/search/saved-film entry paths read; no provider login, settled records or playback engine changed.
- [x] Publication requested (user approved) for matching verified-lock website code: live homepage stats/shifts and orders used old browser locks against the new data guard. Dashboard/profile PIN checks now distinguish read failures from missing PINs; saved PINs unchanged, 1642 tests pass, build OK. Read shared home counters/Working Status, order button/badges/sidebar, screen startup/idle/recovery, portal code/countdown, dashboard/profile/player/shop/discount PIN gates and database guard; backend jobs use service-role bypass. Owner end-to-end verification stops at required 2FA; temporary test session lacks usable Auth assurance. Deployment completion and populated owner UI not yet confirmed; no settled records, settings or existing permissions changed.
- [x] Secure selected order, discount, player-settings and staff push gates; signed-in owner storage forgery, private-key reads, grant forgery and unauthorized push requests rejected; ten tests pass. Real password/PIN unlock and legitimate push delivery remain unverified.
- [x] Secure dashboard, global screen lock and customer portal reads against forged browser unlocks; session-bound grants and direct-data/server checks installed. Real portal-code and dashboard recovery-code flows verified; forged grants, storage/broadcast unlocks and expired profile/order reads blocked; notifications remain readable. One-hour portal limit confirmed. Password/PIN/TOTP completion and an active physical screen share remain unverified; existing peer keep-alive code retained. 1636 tests pass, 27 focused checks pass, preview build OK; publish required for live UI.
- [x] Movie posters open a full details page on Android/Fire TV/phone and shared Windows/Mac, with description, Play/Resume, favourite, vote and Back to posters; no movie play pop-up. Installer releases and physical-player verification not included.
- [x] Released Windows 0.4.129 with the full-screen stop-start fix (the picture is never squeezed to nothing while moving from preview to full screen). Installer size matches the compiler's total, 7-Zip test passes 807 files, and the live download's SHA-256 matches the built file. The build script now stages device-lock.cjs, which the main process needs. Physical Windows full-screen check still owed by the user.
- [x] Add persistent unlink-only lock and local saved-data wipe across Android/Fire TV/phone and shared Windows/Mac: 450 Android and 221 desktop tests pass; simulated desktop unlink/restart shows only the message. Website orders/shared data untouched. Not released or physically tested.
- [x] Released Windows 0.4.127 and universal ad-hoc signed Mac 0.1.127 with new provider categories at the top; 208 desktop tests pass, packaged rule/version checks pass, and both public downloads match checked files. Physical-device playback and Apple-native signature verification remain unavailable on Linux.
- [x] Repair today's published MotoGP guide from the original post: four correctly timed sessions with separate broadcaster lists; parser and saved read-back verified.
- [x] Reviewed twelve saved security findings: five hardened, seven dismissed after verifying existing protection/public reference data; fourteen focused security tests pass. Real signed-in reads return 33 member-role rows, 34 profiles and three staff records.
- [ ] Confirm member/staff page rendering after two-factor authentication; restored owner session stops at the two-factor challenge, which must not be bypassed.
- [ ] Review the new deep security scan when its background result arrives; the quick scan still raises additional policy flags outside the twelve saved findings.
- [x] Published shared VPN purchase fixes: live device quote and buy succeed, signed-out live payment page displays £25.30 through 7 December 2027 and Square card fields on desktop/phone. Eight website and twelve desktop checks pass. Existing Windows 0.4.115, Mac 0.1.116 and box/phone 6.11 use these endpoints without rebuilding.
- [ ] Verify a real paid VPN purchase and native screens on physical Windows/Mac/box/phone devices; no connected devices/payment credentials available. Android focused test could not run because Java is absent.

- [x] Paid VPN setup fixes the provider expiry before use; failed expiry disables the new account, and TV renewal never extends paid VPN. Sixteen focused checks pass; website publication and real paid provisioning remain unverified.

- [x] Correct Get VPN rejecting a saved expiry via a server-only metadata read; separate VPN purchase still ends with TV. Regression checks cover 7 December 2027 and private access. Website publication and real Windows scan/payment remain unverified.

- [x] VPN bought only inside BM Player (box 6.11, Windows 0.4.113, Mac 0.1.114); shop/renewal VPN removed; Profit › VPN tab at $1.99≈£1.57 cost. A real paid purchase not yet tried on a device.

- [ ] Build secure desktop VPN with an embedded WireGuard userspace tunnel, private streaming proxy, connection verification and server controls; release Windows and universal Mac only after tunnel/build/security checks. User confirmed BM Player-only protection.

- [x] Released permanent-BM-key box 5.90 (401); live APK matches built hash, 398 app tests pass. Added current server traffic under Live connections VPN pills; website publication requested for this release.
- [x] Build all current shared desktop changes; Windows and Mac staging succeeds and 189 desktop tests pass. Native VPN release remains blocked below; no pretend controls shipped.

- [x] Live traffic numbers/comparison bars and lowest-first server selection in Settings and both playback engines ship in 5.90; app tests and nine server-selection checks pass. Physical-player verification unavailable.

- [x] Retrieve live VPNresellers raw server figures, remove unverified byte/percentage labels and treat missing readings as unknown; eight selection tests pass.
- [x] User accepted the live VPNresellers API readings; no separate status-page comparison needed.
- [x] Build, permanent-BM-key sign and release box 5.89 (400) with the in-player VPN location control; 396 app tests pass.
- [ ] Complete and release Windows/Mac native VPN: shared secure coordinator and gated IPC prepared, but privileged Windows service and Mac native tunnel/signing setup are not available or verified here; existing desktop downloads remain unchanged.

- [x] Add a VPN location icon to both Android/Fire TV playback engines with an in-player server list and best-server choice; no channel navigation or playback release.
- [ ] Verify VPN location switching on a physical linked player; no physical phone or box is connected. Box 5.90 is released.

- [x] Theme improvements: lighter middle shading, see-through tiles, scene-at-top 1920x1080 pictures, Light/Medium/Strong shading setting, theme-colour selected outline (Android, Windows, Mac). Tests pass, box app compiles.
- [x] Released box 5.72, Windows 0.4.107 and Mac 0.1.108 with theme improvements; website publish scheduled.

- [x] Home-screen themes: 12 outside-stadium football, Kids cartoon, Fairy tale magic and 6 seasonal; website Themes section (switch off/delete), Android Settings › Theme, Windows/Mac Settings › Theme; 178 desktop checks pass.
- [x] Theme build/release task was already superseded by box 5.72, Windows 0.4.107 and Mac 0.1.108; current downloads are newer.

- [x] Desktop Movies opens Cinema and Series opens Recommended, fetching community ratings only for displayed posters; 182 desktop checks pass and both releases include the changes. Full startup playlist refresh is retained.

- [x] Released Windows 0.4.105 and universal, ad-hoc signed Mac 0.1.106 with channel logos and all pending shared updates; uploaded before switching current downloads. Public files match local SHA-256 checksums. Native playback still requires a physical Windows/Mac check.

- [x] Restore provider channel logos in the shared Windows/Mac guide, multi-screen picker and voice results; browser checks confirm logos and failed-image fallbacks, and 21 desktop checks pass. Installers are not rebuilt or published; real-provider desktop verification requires a linked Windows/Mac app.

- [x] Close refresh bypass of pending website 2FA; signed-in browser stays at the code screen after protected-page entry and reload; server functions reject pending verification. Valid-code completion still requires the user's authenticator.

- [x] Released all three apps: Android 5.56 (367), Windows 0.4.102, Mac 0.1.105; each built, obfuscated/packaged, signed, uploaded and switched to current in app_builds. Download endpoints report the new versions.
- [x] Publish the website so the exact rating rules and Details connection history go live; publish scheduled 15 Nov 2026, site responds 200 at https://bmsupport.uk.

- [x] Align website ratings with the box's exact two-minute ping/stall/reconnect/delivery snapshot; prepare atomic playback-bound player reporting. 15 website tests and six Android ChannelLink tests pass; website build OK.
- [x] Requested website publication for the exact rating rules on 15 Nov 2026; deployment completion is not yet confirmed.
- [ ] Verify exact ratings end-to-end on the box; no physical box is connected, and exact snapshots require a new public BM Player build (not requested). Older apps show awaiting box rating rather than an invented Excellent rating.

- [x] Move full-screen history into Details, retaining five-per-page UK-day records; record the current full-screen start without waiting for metrics and exclude previews. 22 focused tests pass.
- [ ] Verify populated Details on the signed-in customer screen; existing account security gate prevents access, and a physical player is unavailable for new-start verification.

- [x] Improve Android broadband test with longer measured transfers, setup-time exclusion and visible phase progress; 356 Android tests pass. Stream traffic remains separate from broadband capacity.
- [ ] Build/release the improved broadband test with buffering notices; verify measured speeds on a physical box (no connected box available).

- [x] Add five-minute reported playback reliability from current-session stalls/reconnects, separate from throughput; 20 tests pass and website build OK. Batched device reports mean this is not an instantaneous signal meter.
- [ ] Publish playback reliability and verify populated customer screen; existing password/PIN gate blocks browser verification.

- [x] Restore full-screen libVLC buffering notices for silent stalls and keep reconnect notices visible; remove misleading broadband-strength ratings from stream throughput. Android suite and 15 website checks pass; website build OK.
- [ ] Release the buffering-notice Android update and publish neutral stream-download labels; real-TV notice verification is blocked by no connected physical box.

- [x] Correct Android live-stream recovery for silent offline stalls and guide/Multi-screen retries; included in public 5.51.
- [x] Built and publicly released permanent-BM-signed Android 5.51 (362); 353 tests pass. Live updater and first TV-install choice report 5.51; public installer is byte-identical, SHA-256 be008525f409f0a533813a794bcf32201f8adfaa7e8b0d5f70a7ed62c458547e. Crash mapping retained privately.
- [ ] Verify recovery on a real offline stream on a TV; blocked by no connected physical box.

- [x] Remove the duplicate customer Connection information tab; show latest reported stream throughput with realtime updates, stale/preview guards and no unproven internet-blame labels.
- [ ] Verify populated latest connection readings on the customer page; signed-in browser remains at the existing password/PIN gate, and new reports require website publication.

- [x] Built and publicly released permanent-BM-signed Android 5.50 (361); 350 tests pass. Live updater and first TV-install choice report 5.50; public installer matches SHA-256 c949d4ad697d670380fd87ca4ace52a55eb55821c27f71b9feed5c44e764cf63. Physical-box verification remains unavailable.

- [x] Add to Android 5.50: remove All from Live TV and Multi-screen categories; default home entry to UK | Free to air while preserving playback return category; replace TV category drawer Close buttons with Press Left on remote to close; all 350 Android tests pass. Publicly released; physical-box check unavailable.

- [x] Prepare Android 5.50: clear pill beside Favourites heading, confirmed Live TV/Movies/Series multi-section clearing, equal-height Settings cards, uncommon options last, plain-language User agent explanation; all 350 Android tests pass. Publicly released.
- [ ] Visually check 5.50 favourites selection and Settings on a physical player; blocked by no connected device.

- [x] Correct Darts colon-separated dual-clock imports: actual post retains 12:55/18:55 GMT, both session names and PDC Event 1 through save/merge read-back; 154 sports tests pass. Website publication remains needed. Live review check was interrupted when the queued post disappeared during testing; no existing guides were changed.

- [x] Refresh the Installer codes page with the existing digital TV-install illustration, clearer form sections, selected-app states and mobile-safe controls; retain all issuance and security behaviour.

- [x] Generate a secure, copyable Downloader link alongside admin-issued Direct Install PINs and website codes; bind its 24-hour capability to the exact issue and retire it on completion.

- [x] Restore member-home stream information immediately beneath Subscription Details, using owner/profile-scoped live devices and showing title, category, device, player, elapsed playback and measured stream connection.

- [x] Built, BM-signed and publicly released Android 5.45 (356) with both warning corrections; 339 Android tests and ten timer/watchdog checks pass. Public updater reports 5.45 and installer matches SHA-256 18481c5641997be7421aeaaadd75c04d441330a17a89781dc0fe191c6f64a3b8. Crash mapping retained privately.
- [x] Traced automatic crashes to next-open delivery using the device's linked website owner (not an active provider login); reproduced detached warning exit failure and fixed both exit and destroyed-owner cleanup with explicit dialog ownership. Included in public 5.45.
- [x] Correct Android's unanswered inactivity exit with an independent shutdown deadline; ten timer/watchdog checks pass, including blocked screen shutdown and cancelling on Continue viewing.
- [x] Built, BM-signed and publicly released Android 5.44 (355) with the inactivity fix; 337 Android tests and ten timer/watchdog checks pass. Public updater reports 5.44; installer matches SHA-256 5cd0be286410074e4e9c063b63e8be2fe6d83582c2cc8448526b52adc44ae436. Crash mapping retained privately.
- [ ] Verify the unanswered warning closes on a physical TV box; blocked by no connected box.

- [x] Built and publicly released BM-signed Android 5.36 (347) with pending preview layering, search entry and proper on-request speed-test fixes; 326 tests pass. Public updater reports 5.36; public download matches SHA-256 21a9b9824a83b86be20aeb8b701e35087971b87af88d1678d0f2a7cfda15c187. Real-box playback and Fire TV microphone dictation remain unverified because no box is connected.

- [x] Fire TV voice entry bypasses Amazon speech activities and clears keyboard-blocking flags after the search dialog opens; 16 focused Android tests pass. No new installer released.
- [ ] Verify microphone dictation stays inside BM Player on Fire TV; blocked by no connected physical Fire TV. Keyboard focus alone does not prove Amazon remote dictation works.

- [x] Correct guide categories/preview stacking without stopping or reattaching its stream; both VlcStage interaction tests pass. Installer rebuild/release is not included in this fix.

- [x] Built and retained BM-signed Android 5.35 (346) with genuine on-request download/upload reporting; all 323 tests pass. Signer matches permanent BM key; installer SHA-256 7472744819e86cb5d3e6d2e67e55ed87850eb7424fa177a1939803b76a568ece. Public download unchanged.

- [x] Replace Live connections traffic estimates with on-request bounded adaptive broadband tests on Android/shared Windows-Mac; preserve actual timestamps and separate stream TCP connection time. Old speeds hidden until genuine tests arrive.
- [x] Prepare Android 5.35 and desktop 0.4.102/0.1.105 code; Android release compiles, all 323 Android tests and desktop regressions pass. Real Cloudflare transfers completed from sandbox (not customer's broadband); no public downloads switched.
- [ ] Verify genuine speed readings on a signed-in physical player; blocked by no connected player. Android fixes released in 5.36; desktop 0.4.102/0.1.105 public release remains outside this Android release request.

- [x] Add current BM Player title/category to customer subscription cards with a shared 15-second refresh, excluding previews and matching each subscription's credential.

- [x] Separate customer charts and IP/location rows into Viewing stats, alongside a Connection information tab containing playback logs; seven daily tabs remain within Viewing stats.

- [x] Stop preview writes/updates in the live connection-history trigger; full-screen transitions remain logged. Three regression checks pass, build OK; database currently has no preview-only history to remove. Real-device transition verification remains unavailable.

- [x] Added seven-day UK customer viewing stats below the customer-card connection log: daily doughnut summaries by watched title, Details tabs, current playback and IP/location/VPN rows. Separate admin-only daily records split midnight credits and expire hourly after seven UK days; existing lifetime totals and 30-day logs unchanged. Ten regression tests pass; preview build OK. Recording starts as the website update is published; old per-session totals cannot accurately reconstruct past daily records.
- [ ] Verify populated customer statistics through the signed-in screen; blocked by existing profile/password/PIN gates and no new daily records before website publication.

- [x] Released Windows 0.4.99 and universal Mac 0.1.102 with protected catch-up skip code; 171 desktop tests pass. Public metadata and byte-identical downloads verified: Windows SHA-256 6d57c6152ac760a9b675d4f52b76fea67df66dc7e1e21af2ef8a2b5325ea8164; Mac SHA-256 871a99b2941d1b23a23fd42f2959c879e1b09af53b46a296b188e1b08d0e2bf4. Mac ad-hoc signing completed; native Apple validation and real playback unavailable in Linux.

- [x] Added shared Windows/Mac catch-up two-minute forward skip, one-minute corrections and encrypted login/channel start memory; 171 desktop tests pass, including actual main-process command execution. Public downloads unchanged.
- [ ] Verify Windows/Mac catch-up against real recordings; blocked by no running authenticated desktop player in this sandbox.

- [x] Built and publicly released permanent-BM-signed 5.29 (340): live preview stays on the same attached surface, expanding beneath transparent full-screen controls instead of detaching and reattaching. All 315 Android tests pass. Live updater reports 5.29; public installer matches SHA-256 41072f33c012eb649df0470c0337181e8a741740d2925fc8be9edbf3a397587a.
- [ ] Real-box verification of 5.29 picture continuity; blocked by no connected TV.

- [x] Built and publicly released permanent-BM-signed 5.28 (339) with same-stream libVLC preview/full-screen handover and return to the guide; 314 Android tests pass. Live updater reports 5.28; public installer matches SHA-256 82663499086452c69748d6f26730846f9bd02caeb28aa1dc28971f18cd6fb183.
- [ ] Real-box check of 5.28 same-stream handover; blocked by no connected TV.

- [x] Built and publicly released permanent-BM-signed 5.27 (338): two-screen Multi-room stacked vertically with Up/Down remote navigation; Triple Room layout and audio preserved. All 312 Android tests pass; bmsupport.uk updater reports 5.27 and public APK matches SHA-256 4ee6a244ff0e448d22ec1baf410667c7f8d2f3285772e5648b29c9b21e652143.
- [ ] Real-box check of stacked Multi-room playback; blocked by no connected TV box.

- [x] Built and retained permanent-BM-signed 5.26 (337) with Triple Room's large picture above two smaller pictures; two-screen layout and highlighted-pane sound unchanged. All 311 Android tests pass. Not publicly released.
- [ ] Real-box playback check of the new Triple Room layout; blocked by no connected TV box.

- [x] Published 5.17 as the public download: home buttons restored; Favourites/Recently watched tabs show items as side-by-side cards. Updater reports 5.17; download SHA-256 990dd9b8 matches the tested signed build (versionCode 328).
- [x] Published 5.18 as the public download: Favourites/Recently watched cards now show posters (Movies/Series) and provider channel logos (Live TV). Updater serves 5.18; download SHA-256 36a8906c matches the tested signed build.
- [ ] Real-box check of 5.18 card pictures; blocked by no connected device.
- [x] Built signed 5.19: libVLC engines no longer attach the sound equalizer when the booster is Off, so Live TV/preview/Multi-screen keep the box's louder hardware audio path. Tests pass; retained asset, not yet public.

- [x] Built and BM-signed 5.16 (327): Favourites and Recently watched are now compact homeCard tiles sitting side by side in their own row under the main tiles; Sports guide/Settings/Multi-screen stay as small buttons. 305 Android tests pass (incl. new savedCardsSitSideBySide); APK retained as an asset. Not yet public.
- [x] Published 5.16 as the public download (updater reports 5.16; download byte-identical to the tested signed build). Real-box check of the two cards still blocked by no connected device.

- [x] Published retained BM-signed 5.11 APK before switching the current public build; live updater reports 5.11 (322) and downloaded file matches SHA-256 be54de6a729db20f3e9257952399f8ccc9daa7452e36decf6868ca510d5c624a. Signing certificate matches public 5.10.
- [x] Prepared BM-signed 5.11 (322): film/episode completion survives replay and restart, attached progress indicators refresh immediately, external-player results enter sync, and upload acknowledgments preserve newer writes; 300 Android tests pass and APK retained. Now publicly released.
- [ ] Verify 5.11 watched-item return/replay on a real TV; blocked by no connected device.

- [x] Released BM Player 5.09 publicly: rebuilt signed APK (versionCode 320, permanent BM signature), uploaded to app-builds first, then switched the current build row. Public updater reports 5.09 and the download is byte-identical to the built APK.
- [ ] Real-box check of 5.09 Left-steps-back on future programmes; blocked by no connected device.

- [x] Released BM Player 5.08 publicly: uploaded signed APK first, then switched current build. Public updater reports 5.08; downloaded APK is byte-identical to the tested build, versionCode 319 and permanent BM signature verified. User will check EPG return and Catch up on real TV.

- [x] Added Catch up to supported Live TV channels' play pop-ups, opening the existing archive and returning to the chosen category; rebuilt BM-signed 5.08 with 295 passing tests and retained its updated APK. Now publicly released; real-box playback check blocked by no connected device.

- [x] Built and BM-signed 5.08 (319): closing Live TV categories restores previous EPG row/time/scroll and focus; selecting the same category preserves position; box Category pill is display-only. All 293 Android tests pass; APK retained and now publicly released with Catch up menu addition.
- [ ] Real-box check of 5.08 category closing and display-only label; blocked by no connected device.

- [x] Built, signed and publicly released 5.07 (versionCode 318): Live TV left-edge Categories tab removed; bold "Press Left on your remote to list the categories" hint beside the box Category pill; phones keep the Categories pill in the View EPG bar. All Android tests pass; public updater serves 5.07 and the download matches the signed APK.
- [ ] Real-box check of the 5.07 guide layout (hint beside Category pill, no edge tab); blocked by no connected device.

- [x] Made 5.05 the public BM Player download: uploaded first, switched current build, public updater returns 5.05 and downloaded APK SHA-256 matches versionCode 316; 285 tests with zero failures/errors.
- [x] Built permanent-BM-signed 5.06 (317), retained APK asset: compact play menu, parental control first in Settings with in-app PIN pad, category row actions preserve the chosen identity; canceling PIN replacement preserves protection. All 288 Android tests pass.
- [x] Released 5.06 publicly: updater returns 5.06, public APK matches the tested build SHA-256, permanent BM signer and versionCode 317 verified; 288 tests pass.
- [ ] Install and verify 5.06 pop-up, PIN and category controls on the Amazon box; blocked by no connected box (ADB device list empty).

- [x] Website Direct Install blocks future step buttons and Next until active-run confirmation; completed steps stay accessible. Seven navigation/PIN tests pass; website build OK.
- [ ] Full signed-in Direct Install navigation check: initial future-step disabled state observed, but account/profile changes interrupted subsequent browser navigation; complete flow remains unverified.

- [x] Android 5.05 startup waits for the update check; Update now blocks playlists through download/install, Later/no update/offline check permits refresh. All 285 tests pass and permanent BM signed build retained; publicly released.
- [ ] Real-box verification of 5.05 startup update/install order; blocked by no connected device.

- [x] Android tester feedback built as 5.04: visible Live categories tab, long Back for current preview, hide/show category navigation (All/search keep content), clearer buffers/settings, optional configured external players with BM Player first.
- [x] All 284 Android tests pass; release builds and permanent BM signer verified; APK retained as an asset.
- [x] Released 5.04 publicly on request: uploaded to app-builds first, then made current; bmsupport.uk public updater reports 5.04 and downloaded APK hash/signature match the tested build.
- [ ] Verify 5.04 remote holds, installed external-player launch and playback on a real box; blocked by no connected device; user will install and test.

- [x] Released signed 4.85 publicly: bmsupport.uk updater reports 4.85; live APK SHA-256 matches tested build and permanent signer verified.
- [ ] Confirm GJ installed/runs 4.85 and test Movie Premiere there; no device attached, GJ still last reported 4.78 at 21:22 UTC with no post-release reports. Tester must update and play Movie Premiere; the newly allocated Virgin Media box belongs to danej, not gj.

- [x] Diagnosed an endless seek-on-frozen-decoder recovery loop (10 Movie Premiere freezes/minute, BBC no reports); built signed 4.85 with Movie Premiere clean-keyframe startup, same-feed fresh decoder/surface retries then in-app backup. All 256 Android tests pass, including the stage recovery flow; permanent signer matches public 4.84. 50Hz unchanged; public release verified.
- [ ] Verify Movie Premiere on Virgin Media with 4.85; blocked by updated real-box access. Upstream feed/ISP cause remains unproven because no raw stream or decoder errors are available.

- [x] Released signed BM Player 4.84 through the public updater: live info returns 4.84, downloaded APK is byte-identical to the tested build and permanent BM signer verified (versionCode 295).
- [ ] Confirm GJ installed and ran 4.84; blocked by no connected box and no new check-in (last reported 4.78 at 21:22 UTC on 13 Nov). Tester must use Settings › Update app and reopen BM Player.

- [x] Built signed Android/Fire TV 4.84: Films and Series use sliding category drawers, Left opens from any poster row's left edge while normal across-row navigation remains, phones have a left-side Categories control, and OK/tap selects and returns to posters. All 252 Android tests pass. APK saved without switching public update; real-box testing unavailable (no connected device).

- [x] Built signed Android/Fire TV 4.83 with pane-local Multi-screen black-picture recovery: fresh decoder/surface after 10s black or 4s frozen while READY, maximum three restarts, channel/audio preserved, stale callbacks rejected. All 250 Android tests pass including pane replacement; APK saved without switching the public update. Real-box playback unverified: no connected device.

- [x] Built and released Android/Fire TV 4.82: Left opens categories from any Live TV guide row/time without scrolling to the header; 244 tests pass, permanent signer verified and live APK byte-identical. Real-box interaction unverified: no connected device.

- [x] Released Android/Fire TV 4.71: removed full-screen rate measurement and switching, disabled Media3 surface rate requests; startup confirmation unchanged. All 14 targeted tests pass, permanent signer and exact live APK verified; real-TV playback unverified (no connected box).

- [x] Release Android/Fire TV 4.70: keep 50Hz OK button inside TV-safe bounds with scrollable message and density-correct button sizing; 13 existing tests pass, permanent signer and live APK verified. Real-TV visual check remains unverified.

- [x] Release Android/Fire TV 4.69: picture with OK confirmation explaining smoother 50Hz playback and a few seconds of black screen; switch only after OK, then immediately enter linked-device check without a second warning. All 13 tests pass; permanent signer and exact live download verified. Real-TV visual check remains unverified.

- [x] Release Android/Fire TV 4.68: opening video first, then visible 50Hz switch, then device-link screen; 13 display/startup tests pass, permanent signer and exact live APK verified. Real-TV picture/switch check remains unverified.

- [x] Correct all four BM Player PDF guides: remove account-number entry and clarify choosing the app login during device linking. Regenerated and uploaded all four private PDFs; authenticated read-back matches exactly and public access is blocked. All 15 pages visually inspected: existing sparse install pages remain unchanged, no clipping or overlap. Five guide checks pass and build OK. Full card-opening recheck blocked by profile selection; hidden legacy article bodies remain front-page-locked and are not rendered for these guides.

- [x] Fix zero-value manual-order notifications using the finished transaction total; live deferred trigger verified, Matty Brown alert repaired to £60.00 and Alex Shimmin to £65.00, saved amounts read back, six regression tests pass and build OK. Dashboard visual check not performed; no real orders created during testing.

- [x] Correct manual-order customer labels (Orders and Profit & costs) and remove order creation from the customer-card email dialog; verified MANUAL-595281's saved customer is Alex Shimmin, six tests pass and build OK. Full dashboard check blocked by password/staff PIN; website changes need publishing.

- [x] Fix manual-customer checkout email errors and exclude paid orders from the email picker; reproduced missing email-column error for MANUAL-595281, live RPC now prepares successfully, 13 tests pass and build OK. Actual button/send check blocked by dashboard password/staff PIN; no email sent during testing.

- [x] Add optional existing-customer expiry to manual customer creation and show it on the customer card; five tests pass, expiry storage/list verified and build OK. Full signed-in form check blocked by profile/password/staff PIN gates; publishing needed.

- [x] Add manual customers without creating accounts; save email and provide an explicit customer-card secure-checkout email action. Account creation remains at checkout completion; five tests pass and build OK. Signed-in end-to-end email check blocked by dashboard password/staff PIN; publishing needed.

- [x] Give each Multiple accounts login its own card, expanding after customer sorting to keep owners adjacent; preserve original customer/account editing and other tabs. Six checks pass and build OK. Full dashboard visual check blocked by password/staff PIN gate; publishing needed.

- [x] Match Knowledge Base player PDF opening to Install Guides: modal over unchanged cards, desktop toolbar-hidden PDF and mobile scrolling pages. All four signed-in desktop opens, mobile pages and return to cards verified; five guide checks pass. Website changes need publishing.

- [x] Create four illustrated multi-page BM Player PDFs in private storage and open them in a paged reader without download controls; front-page cards preserved. All four signed-in opens/page turns and blocked public PDF access verified; 10 tests pass. Visual PDF QA reduced sparse pages and enlarged text; final pages show no clipping or overlaps. Website changes need publishing.

- [x] Preserve and lock the screenshot's Knowledge Base front page and four guides; signed-in desktop, guide opening, search and rejected article/category edits verified; four regression checks pass. Frontend changes need publishing. Mobile inspection showed existing portal header overflow, outside this request.

- [x] Re-restored Peacock Rinkside and UFC press-conference channels lost again before the cleanup fix went live; DAZN Thursday channels unknown (need user).
- [x] Restore UFC's missing channel and finish; fixed shared End-row cleanup, verified signed-in read-back and 11 tests (cleanup fix needs publishing).

- [x] Restore Peacock's missing Rinkside channel and end time from the original post; verified signed-in guide read-back and regression tests.

- [x] ATP Tour card showed stale "Wednesday, 23rd September · 09:00 BST" summary — fixed stored excerpt; manual guide saves now refresh auto summaries from the first listing (needs publish)
- [x] Built signed 4.86: first player keeps late VIP Cinema/Movie Premiere frames instead of freezing for a keyframe; 260 tests pass. Not yet released.

- [x] Published BM Player 5.19 (versionCode 330): sound booster Off now detaches the equalizer so Live TV, guide preview and Multi-screen use the box full-volume path. Upload verified byte-identical to the signed tested build; public updater reports 5.19. Real-box volume check pending.
- [x] Built and retained signed BM Player 5.20 (331): whole uncropped provider posters in Favourites and Recently watched; home buttons and channel logos unchanged. 304 tests passed; BM signature verified. Not public; real-box appearance unverified.
- [x] Fixed adult history privacy in unreleased 5.20: provider category IDs resolved once per list, shared reads/writes exclude adult and unknown-category items and purge older history; adult name checks added. All 305 tests pass including save/purge regression. Signed installer rebuilt and retained; not public and real-box check unavailable.
- [x] Rebuilt retained signed 5.20 with direct live gain (no equalizer's -12 dB attenuation), decoded PCM movie/series audio for loudness effects, accurate dB labels and preserved Multi-screen mute. All 307 tests pass; BM signer verified. Not public; listening check blocked by no connected box. Movie/series Dolby passthrough now disabled for boost-compatible PCM output.
- [x] Published BM Player 5.20 (331): uploaded verified retained signed installer before switching current build; bmsupport.uk updater returns 5.20 and public APK is byte-identical (SHA-256 ec596096162c101f7f2c0896155ee052dc1c3a697519d580ca8b84758f009530), internal version 331/5.20 verified. Real-box install/listening check unavailable.
- [x] Published BM Player 5.30 (341): catch-up Skip to listed start and one-minute skips stop the old recording cleanly and ignore its late finished signals, ending the pull-back loop. Public updater reports 5.30; installer byte-identical to the signed build (SHA-256 6581fd795fe07a15da75aab508e82c7f93fa2f4bd4605ddf9f8060463cb7917c). Real-box skip check unavailable.
- [x] BM Player 5.31: catch-up skip moves forward (Skip ahead 2 min) and remembers each channel's real start; public
- [x] Viewing stats: connection strength bars, buffering count and slow-internet/channel diagnosis (website)
- [ ] Android 5.33 sends measured speed (code done, APK build pending — sandbox build tools wiped)
- [ ] Windows/Mac send measured speed (not started)
- [x] 5.46: dropped Live TV channels auto-reconnect for up to 2 minutes (published)
- [x] Published BM Player 5.52 (363): improved broadband speed test (longer measurements, clearer progress) so Settings shows a real broadband figure; buffering notices restored on the live player. 356 tests pass; public APK byte-identical to signed build (SHA-256 acfbc43fac2db3d5b20549be40ec75b0a09fb79b57078a319d4c97993283d3c0). Real-box speed-test check unavailable.

- [x] VPN on your box: provider list (9), locked VPN details, best-server picker (closest, then fewest connections), Link Device 3rd column, box collect/report endpoints. 4 picker tests pass.
- [x] BM Player 5.62 (373) built-in WireGuard VPN, released; NordVPN token / Surfshark key auto-pick best server, others paste a WireGuard file.
- [ ] Try VPN on a real box with a real VPN account: no box or VPN account available here.
- [ ] Owner Tools VPN providers on/off list (admins can already be given it; screen not built yet).
- [x] Built, BM-signed and publicly released Android 5.63 (374) with Private DNS (Cloudflare then Google encrypted lookups for channel-list/TV guide servers, 3s fallback to normal DNS, on by default, Settings switch); 385 tests pass. Public download is byte-identical, SHA-256 9ac1ee4d059bc32184b6a633d6836cb1ce9f6dd47a15eed25c6f1d4e9477326e. VPN on your box removed; physical-box verification unavailable.

## BM Player themes
- [x] Theme mock-ups (23) for approval
- [x] Outside-stadium versions of the 12 football themes for comparison
- [x] Released themes: box 5.71 (382), Windows 0.4.106, Mac 0.1.107; public downloads byte-identical to builds. Real-device check unavailable.
- [x] Admin Themes page: owner can switch off/remove themes

## Stream address protection
- [x] Seal server address and username on the box (Keystore)
- [x] Remove outside video players (exposed the stream address)
- [x] Release box 5.77
- [x] Remove old VLC app hand-off; release box 5.78

- [x] Refresh cross-device watched positions before opening titles from Favourites/Recently watched on Android, Fire TV, phone and shared Windows/Mac code.
- [ ] Verify the Favourites hand-off on physical players after new app releases; no physical players are connected and release was not requested.

- [x] Built, signed, uploaded and registered box 6.29 (440), Windows 0.4.121 and universal Mac 0.1.121 with the Favourites resume-position fix; 433 Android and 212 desktop tests pass, public downloads match built hashes. Physical-device hand-off remains unverified (no connected devices).

- [x] Private DNS home switch released (box 6.31, Windows 0.4.123, Mac 0.1.123)
- [x] Released Windows 0.4.128 and Mac 0.1.128: Films/Series merged Search+Voice into one Search pill opening a type-or-voice dialog; TV guide opens on UK | Free to air (no All). 208 desktop tests pass; installers verified by extraction; live downloads serve exact new bytes. Physical-device check unavailable.
- [x] Referral credit for referrer (new customer first order only), Referrals page with reward table
- [x] Removed trailing dates from Today’s Live Events EPG titles and added No Event Scheduled in empty slots on Android/Amazon and shared Windows/Mac, including startup/restored guide reads. 247 desktop tests and 11 native helper tests pass (native programme model stub, no Android SDK); controlled desktop guide checks pass at 1280×720 and 740×360. Player installers not rebuilt/released; physical-player checks unavailable.

- [x] Unschedule Boro forum cron jobs (team-sheet, match-events, match-thread); hold scores/fixtures/reminders, which predictions still needs
- [x] Delete MFC fantasy manager and score predictions completely (pages, data, timed jobs)
- [x] BM Browser (tv-downloader): honest browser-style app with address bar, file downloads and user-confirmed app install; APK (Amazon) and AAB (Google Play) built on the BM key, privacy-policy section added. 9 tests pass. Not run on a real device. [ ] Store icon/banner/screenshots and console uploads wait on the user; website needs publishing for the privacy section.

- [x] Released Windows Installer 1.66.0 and Mac 1.0.3 with phone wording
- [x] Direct Install wizard: last option "Use Downloader app" to install BM Direct Install without BM Support Installer

- [x] Issued installer codes: separate 24-hour tab, encrypted reload-safe displays and reported stages refreshing every five seconds; nine tests pass, preview build OK. Full signed-in screen verification blocked by required owner 2FA.

- [x] System Status: Upcoming maintenance tab (staff schedule what/when in UK time); outage message posted automatically 5 minutes before start via the existing every-minute job
- [x] Boxing import: preserve all 12 numbered feeds, separate prelim sessions and their supplied end times in the real queued post; 37 focused checks pass, including canonical save/read-back and player reads. Website publication and signed-in retry remain with the owner.
- [x] BM Support File Manager Amazon 3.0: reopens itself after Total Commander/X-plore installs (where Fire OS allows) and opens the manager at Download › BM File Manager. Built, signed (33 native tests pass) and handed over. [ ] Owner uploads to Amazon and tries both on a real Fire TV.
- [x] Stripe is the default gateway: card and Pay by bank open the full-page Stripe checkout on secure orders, VPN payment and Shop orders; Square only on manual orders staff set to Square; a finished card payment returns straight to the secure order. Verified in a browser with Stripe's test card on stubbed order data (no real order). [ ] Owner tries one real order after publishing; Shop order pop-up not viewed signed in (2FA).

- [x] Helper Activator 1.0.2 (Windows + Mac): found Devices can now be selected after the search (the list read the wrong address field). Built, uploaded and wired to the ticket links. Needs publishing; delete superseded 1.0.0/1.0.1 computer assets afterwards. Not tested on a physical Device.
- [x] Helper Activator 1.0.3 (Windows + Mac): a Device without the Helper no longer fails with "Could not communicate with the Device"; errors now state the real reason. Activator downloads read the current release from the database, so 1.0.3 is live without a republish once the release-lookup code is published. Reproduced and checked with a simulated Device only.
- [ ] Windows/Mac BM Support Installer shares the same fault in its connection wrapper (`windows-tv-enabler/electron/main.cjs`); offered to the owner, not yet changed.
- [x] Helper code stays put: Activator 1.0.4 (Windows + Mac) opens Helper once after its final check, and Helper 2.9 keeps one code until "New code" is pressed. All three are live on bmsupport.uk (live Windows download byte-identical to the build). Checked with a simulated Device only.
