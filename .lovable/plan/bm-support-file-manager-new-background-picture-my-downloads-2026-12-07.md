# BM Support File Manager: new background picture + My downloads open button

## 1. New background picture (both Amazon and Google)
- Generate one new wide picture: a person at a desk sending files from a computer, with a laptop/screen and a TV or streaming stick nearby, files flowing between them. Clean, professional, dark tones so the text stays readable. No logos, no text, no streaming/TV-channel imagery.
- Show it to you for approval first.
- Once approved, it replaces the current app background (main screen and opening splash), with a dark overlay so buttons and lists stay easy to read.

## 2. "Open" on a file in My downloads (Amazon)
Our Amazon app cannot install files itself: Amazon approved it as install-free, and adding hidden or undeclared installing risks the developer account (BM Player included). So the button will do the allowed version:
- Tapping a downloaded app file shows an "Open with…" choice, so the customer picks File Commander (or another installer app already on the device), which then installs it.
- If no app on the device can open it, a "Get File Commander" button opens File Commander's Amazon Appstore page so the customer can install it, then press Back. When they return to our app, it checks for File Commander and opens the same file in it straight away, without another tap. The first time only, Fire TV asks the customer to allow File Commander to install apps. After that, installs go straight through.
- The Google version keeps its existing Install button unchanged.

## 3. Release
- Amazon version goes to 2.5, Google to 2.4 (picture change only), signed store files saved in your Files with release notes that openly describe the Open with… button.

## Technical details
- Picture: replaces `main/res/drawable-nodpi/bm_background.jpg` (used by FileManagerActivity frame and splash), compressed for TV memory.
- Open: Amazon flavor only, ACTION_VIEW with a content URI from a scoped provider for the Download/BM File Manager folder, `FLAG_GRANT_READ_URI_PERMISSION`, chooser intent; when no handler exists, the Get File Commander button opens the Appstore listing via `amzn://apps/android?p=com.mobisystems.fileman` with an https Amazon fallback; no REQUEST_INSTALL_PACKAGES, no PackageInstaller. Update tv-downloader/AGENTS.md rule ("no FileProvider" stays true for Google; Amazon gains a read-only share provider).
- Test the chooser intent in the Amazon unit tests and confirm the merged Amazon manifest still has no install permission.
