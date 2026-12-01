# tv-downloader (BM Browser) rules
- Store-listed browser (Amazon Appstore + Google Play), package `uk.bmsupport.downloader`, signed with the permanent BM key (Play App Signing upload key). Why: one key keeps the developer accounts consistent.
- It must stay a plain browser: no built-in links, shortcuts, offers, adverts, sign-in or tracking, and no BM streaming/TV wording. Why: store review and the user's chosen scope.
- Never hide or disguise that it downloads and installs apps: the listing, the About screen and the Google install-permission declaration say so openly. Why: concealing behaviour from reviewers risks the whole developer account (BM Player included).
- Installs only after the user presses Install, through PackageInstaller (no FileProvider, never silent). Privacy text lives in the website's /privacy-policy "BM Browser app" section.
