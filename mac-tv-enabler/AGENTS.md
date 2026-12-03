# Mac BM Support Installer rules
- Reuses `windows-tv-enabler/` main process, preload, renderer and core unchanged (adb path is platform-switched); change shared behaviour there, never fork it here.
- Build on Linux: `BM_MAC_ADB=<platform-tools-latest-darwin adb> bun mac-tv-enabler/build.cjs`, `@electron/packager` darwin arm64+x64 with `--extend-info` adding NSLocalNetworkUsageDescription (macOS blocks TV discovery without it), merge Mach-O files with llvm-lipo, ad-hoc sign with rcodesign, `zip -y`. Served via `/api/public/tv-enabler-mac` from the app_builds row "BM Support Installer for Mac" (is_current false so it never lists as a card).
- Unsigned: customers right-click › Open the first time; keep that note on every Mac download.
