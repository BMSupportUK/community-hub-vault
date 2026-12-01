# BM Downloader app for Amazon Appstore and Google Play

## Goal
A BM-branded Downloader-style Android app, published on the Amazon Appstore (Fire TV) and Google Play (Android phones and Google TV). It uses the existing Google developer account, so there's no new fee. The Amazon account is free.

## What the app does
- Big address bar, remote-friendly. Type a web address or a short BM code, such as 4 to 6 digits.
- Built-in simple browser for opening web pages.
- Downloads files with a progress bar, then offers "Install" for app files.
- Files list showing what was downloaded, with delete.
- BM Support shortcuts: BM Player, BM TV Enabler and Install Guides, pointing at your existing download links.
- Works with a TV remote (D-pad) and touch screens.
- No sign-in, no adverts, no tracking.

## Store requirements
- Privacy policy page on bmsupport.uk (new public page).
- App icon, banner, screenshots (TV and phone), descriptions and age rating.
- Google Play: a declaration for the "install other apps" permission, a data safety form and a content rating questionnaire.
- Amazon: a Fire TV listing and the device targeting form.
- Wording kept neutral (a "file downloader and browser"), with no mention of TV channels or streaming, so review is less likely to reject it.

## Steps
1. Build the app in its own new folder, on the permanent BM signing key.
2. Add the short-code lookup on the website, so a code opens one of your approved download links.
3. Add the privacy policy page.
4. Make the store icon, banner and screenshots.
5. Build the release files: an APK for Amazon and an app bundle for Google Play.
6. You upload them in each store console. I'll give you every listing text ready to paste.

## Costs
- Amazon: £0. Google Play: £0, already paid.
- Only my build time. No new hosting.

## Risks
- Either store may reject the app, or remove it later, if they link it to sideloading streaming apps.
- Google can refuse the install permission. The fallback is a download-only version.
- Updates go through store review each time.

## Technical details
- New `tv-downloader/` Android project (minSdk 22 for older Fire TV, targetSdk 35), with its own `AGENTS.md`.
- Installs use PackageInstaller with REQUEST_INSTALL_PACKAGES, and an "allow unknown apps" prompt when needed.
- Short codes come from a new public read-only route `/api/public/dl/$code`, backed by an admin-managed `download_codes` table (code, target URL, label). It returns the URL only, with no private data.
- Downloads go through the existing logged download proxy, so `logDownload` still records them.
- Google Play needs an AAB signed through Play App Signing, with the upload key kept as the BM key.
