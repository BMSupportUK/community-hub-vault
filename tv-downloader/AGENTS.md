# tv-downloader (BM Support File Manager) rules
- Store-listed file manager (Amazon Appstore + Google Play), package `uk.bmsupport.downloader`, signed with the permanent BM key (Play App Signing upload key). Why: one key keeps the developer accounts consistent.
- It is a file manager with a built-in installer: My downloads, the device Download folder, USB sticks, Install/Delete, Android's file picker and "Download from link". It never opens web pages (no WebView). Why: Amazon rejected the browser version under its third-party browser policy.
- No built-in links, shortcuts, offers, adverts, sign-in or tracking, and no BM streaming/TV wording. Why: store review and the user's chosen scope.
- Never hide or disguise that it downloads and installs apps: the listing, the About screen and the Google install-permission declaration say so openly. Why: concealing behaviour from reviewers risks the whole developer account (BM Player included).
- Installs only after the user presses Install, through PackageInstaller (no FileProvider, never silent). Privacy text lives in the website's /privacy-policy "BM Support File Manager app" section.
