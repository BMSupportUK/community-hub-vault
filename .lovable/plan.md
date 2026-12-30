# BM Player user guide for Android and Amazon (PDF)

A detailed, customer-facing PDF that explains every part of BM Player 7.22 on Amazon Fire TV and Android / Google TV, step by step, with a picture of each screen. Delivered here in chat as a file. Nothing on the website or in BM Player changes, and the existing Knowledge Base guides stay as they are.

## 1. Make the screen pictures

- Draw each real BM Player 7.22 screen at TV size (1920 x 1080) straight from the app's own screens, so the pictures match what customers see.
- Fill the screens with sample content only: made-up channel names, films, series, guide listings and a sample account. No real customer details, logins, service addresses or adult content appear.
- Where a step needs it, mark the picture with a numbered ring or arrow on the button being described.
- First step of the work is a short trial on the home screen and one poster screen. If a screen cannot be drawn faithfully this way, I will tell you which ones and ask for a photo of those instead of inventing a picture.

## 2. Guide contents

Each chapter uses numbered steps written for the remote control, with the picture beside the steps.

1. Welcome and what you need (remote buttons used in the guide: arrows, OK, Back, Menu)
2. First opening: website PIN, Device code and linking to your BM Support account
3. The home screen: Live TV, Movies, Series, the Refresh boxes with their updated date and time, and the row of smaller buttons
4. Updating your playlist: the moving bars and counts for each section
5. Live TV: categories and channels, starting category, Now and Up next, the TV guide, numbered event channels
6. Watching: player controls, picture size, swapping channel, backup player, "Carry on watching?"
7. Movies: category list on the left, Recently Added, Search and Sort beside the heading, film page, ratings and star voting, Resume
8. Series: Recently Added, seasons and episodes, watched bars, new episode alerts
9. Favourites: adding and removing with the heart, where favourites appear, synced across devices
10. Search: the one home search across Live TV, Movies and Series, recent searches, tips for better results
11. Continue watching and Recently watched
12. Sports Guide, Catch up and Radio
13. Reminders: setting and removing a guide reminder
14. Settings, one by one: Text size, Selection highlight, themes, category order and hiding, parental PIN and adult categories, panel lock, VPN add-on, Check my connection and Send to BM Support, app updates
15. Multi Room and device rules in plain words
16. When something goes wrong: "Waiting for your internet", the "Couldn't play" panel (Try again, Swap channel, Report a problem), announcements, inactivity prompt
17. Quick reference table: "I want to..." and where to press
18. Getting help: tickets and support@bmsupport.uk

Fire TV and Android / Google TV share the same screens; any place they differ gets a clearly labelled note. Phone-only layouts are left out of this guide.

## 3. Design

- A4 portrait, BM Support colours matching the Sports Finder PDF, cover page, contents page with page numbers, chapter headers, footer with bmsupport.uk and page number.
- Steps and their picture kept together on a page; pictures large enough to read button names.
- Wording follows your existing rules: "Main" names as they appear in the app, account number never entered in BM Player, installer called "BM Support Installer".

## 4. Check and deliver

- Every step is checked against the current app screens so no button or setting is described that isn't there.
- Confirm no login details, service address or adult content appear in any text or picture.
- Render every page and look at each one for cut-off pictures, bad page breaks and unreadable text, and fix what I find.
- Deliver the PDF in chat as "BM-Player-Android-Amazon-User-Guide.pdf".

## Technical details

- Screens rendered from the real activities with the existing Robolectric test setup in native graphics mode at a 1920 x 1080 TV configuration, seeded with fixture data; a capture-only test class kept out of the normal suite, no change to app source or release.
- PDF assembled with Python ReportLab; working files under /tmp, final file in /mnt/documents.
- Feature list taken from the app code and project memory at build time; anything found in the app but missing above is added, anything above not found is dropped and reported.

## Optional ideas

- A matching Android phone guide afterwards.
- Later, replace the short Knowledge Base Fire TV / Android TV guide with this one.
