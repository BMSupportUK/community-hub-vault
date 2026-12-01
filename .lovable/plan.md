# BM Downloader app for Amazon Appstore and Google Play

## Goal
A BM-branded Downloader-style Android app, published on the Amazon Appstore (Fire TV) and Google Play (Android phones and Google TV). It uses the existing Google developer account, so there's no new fee. The Amazon account is free.

## What the app does
- Looks and works like a normal web browser: address bar at the top, back/forward/refresh, home page with a search box.
- Typing a download address (e.g. bmsupport.uk/download) or any file link downloads it and offers "Install" for app files.
- The store listing and the app's own about screen openly say it can download and install apps; nothing is hidden from reviewers.
- Downloads files with a progress bar, then offers "Install" for app files.
- Files list showing what was downloaded, with delete.
- No built-in links, shortcuts or offers. It's a plain downloader with BM Support branding only.
- Works with a TV remote (D-pad) and touch screens.
- No sign-in, no adverts, no tracking.

## Store requirements
- Privacy policy page on bmsupport.uk (new public page).
- App icon, banner, screenshots (TV and phone), descriptions and age rating.
- Google Play: a declaration for the "install other apps" permission, a data safety form and a content rating questionnaire.
- Amazon: a Fire TV listing and the device targeting form.
- Listing describes it honestly as a "browser with file downloads and app installs", with no mention of TV channels or streaming, so review is less likely to reject it.

## Steps
1. Build the app in its own new folder, on the permanent BM signing key.
2. Add the privacy policy page.
3. Make the store icon, banner and screenshots.
4. Build the release files: an APK for Amazon and an app bundle for Google Play.
5. Submitting: I can't sign in to the Amazon or Google Play consoles, so you'll do the final upload. I'll give you every file, the listing text ready to paste, and step-by-step clicks for each store.

## Costs
- Amazon: £0. Google Play: £0, already paid.
- Only my build time. No new hosting.
- Google Play: new personal developer accounts must run a closed test with 12 testers for 14 days before going public. Older accounts are exempt.

## Risks
- Either store may reject the app, or remove it later, if they link it to sideloading streaming apps.
- Google can refuse the install permission. The fallback is a download-only version.
- Updates go through store review each time.

## Technical details
- New `tv-downloader/` Android project (minSdk 22 for older Fire TV, targetSdk 35), with its own `AGENTS.md`.
- Installs use PackageInstaller with REQUEST_INSTALL_PACKAGES, and an "allow unknown apps" prompt when needed.
- No website or database changes beyond the static privacy policy route.
- Google Play needs an AAB signed through Play App Signing, with the upload key kept as the BM key.
