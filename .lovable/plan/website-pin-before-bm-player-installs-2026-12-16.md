# Website PIN before BM Player installs

## What the customer will see

The BM Player guide for Android and Amazon gains one new step, placed straight before "Download BM Player":

```text
Downloader route                 BM Support File Manager route (Amazon only)
1 Get Downloader                 1 Get BM Support File Manager
2 Turn on developer options      2 Get Total Commander or X-plore
3 Allow unknown apps             3 Turn on developer options
4 Let Downloader save files      4 Allow unknown apps
5 Your website PIN   (new)       5 Your website PIN   (new)
6 Download BM Player             6 Download BM Player
7 Install BM Player              7 Install BM Player
```

- **Your website PIN**: the website makes a four-digit PIN for that customer and shows it in large digits, with a "Make a new PIN" button. It lasts 24 hours, the same as the download code.
- **Download BM Player**: the customer types the download address on the Device as now. The Device then shows a BM Support screen asking for the PIN. Only the correct PIN starts the download, so BM Player cannot be downloaded or installed without it.
- The website moves on by itself: PIN step ticks when the Device accepts the PIN, the download step ticks when the file arrives, and the "BM Player installed" box with "Go to Link Device" appears last, exactly as today.
- Wrong PINs: five tries, then the customer makes a new PIN on the website.

## What stays the same

- Step order rules already agreed (developer options, then unknown apps, then Downloader's Allow prompt, then download).
- The "already installed and linked" notice, the installed box, and Link Device.
- Links staff create for customers without a website account carry no PIN and work as they do now.
- No Installer app, Installer PIN or Direct Install is brought back; this PIN belongs only to the BM Player download.

## One thing to know

Android and Amazon do not let anything ask a question at the moment an app installs, so the PIN is asked at the download: no PIN, no file, nothing to install.

## Build steps

1. Check how BM Support File Manager sends the code, to confirm it can show the PIN screen without an app update.
2. Save the PIN with the customer's download code and lock the download until it is entered.
3. Add the PIN screen the Device shows, built for a remote control (large number pad, clear error text).
4. Add the new step to both routes in the guide and keep later steps locked until the PIN is accepted.
5. Update the admin copy of the customer instructions to mention the PIN step.
6. Add tests for the rule: no PIN or wrong PIN gives no file, correct PIN gives the file, five wrong tries lock it, staff-made links are unaffected.
7. Check both routes in the running guide.

## Technical details

- `app_transfers`: add nullable `pin_hash`, `pin_verified_at`, `pin_attempts` (additive migration). The PIN is shown once from the server function that issues it and kept in the guide's state; only its hash is stored.
- `issuePlayerInstallTransfer` (src/lib/player-install.server.ts) also creates the PIN; rows without `pin_hash` (admin links, legacy Direct Install codes) skip the gate.
- `src/routes/api/public/a/$token.ts`: for a PIN-protected transfer, GET without a verified PIN returns the HTML PIN form; POST checks the PIN in constant time, counts attempts atomically, sets `pin_verified_at`, then serves the APK. Range continuations are allowed only after verification. Existing guess limiting and `logDownload` stay.
- `src/lib/player-install.ts` and `src/lib/file-manager-route.ts`: add the `pin` part before `send`; `playerPartLocked` also locks `send` until `pin_verified_at` is set. Presentation still never marks an install.
- `PlayerInstallSteps.tsx`: render the PIN part; the existing 5-second poll reads `pin_verified_at`.
- If step 1 shows File Manager fetches the file directly and cannot display the PIN form, it gets a small update (version 3.1) with a PIN box, which must go through Amazon's review; until approved, that route would accept the PIN typed after the code in the existing box.
- Record the rule in `src/components/app/AGENTS.md` and project memory.
