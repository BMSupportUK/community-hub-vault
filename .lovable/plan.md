# Getting the BM installer onto any TV, without relying on Downloader

## The idea
Give customers three ways in, so if one is missing they use the next. The website shows them in this order on one "Get the installer" page.

```text
1. Our own app from the Amazon / Google store  (BM Support File Manager)
2. Send from phone or PC over home Wi-Fi        (BM TV Enabler)
3. Downloader with a short code                 (only if they already have it)
```

## Route 1 – our own store app (main route)
- Customer searches "BM Support File Manager" in the Amazon Appstore or Google Play and installs it. No Downloader needed.
- On the website they press "Get installer code" and get a short 6-digit code.
- In the app they choose "BM Support download", type the code, and the installer is saved to the TV.
- Fire TV: they open it from the TV's own file manager and press Install. Google TV: the app's Install button opens Android's installer.
- Only works for files from bmsupport.uk, as the app already allows.

## Route 2 – send from phone or PC (fallback when no store app)
- Customer turns on debugging on the TV, opens BM TV Enabler, picks the TV and presses "Send installer".
- The installer goes straight onto the TV with no typing on the TV.

## Route 3 – Downloader
- Kept as it is today for people who already have it.

## What changes on the website
- New "Get the installer" page in Install Guides with the three routes, the code box and short videos.
- Short codes map to the existing expiring installer download links, so they last 24 hours and stop working once setup is done.

## Things to know
- Route 1 depends on Amazon approving File Manager 2.3; until then Route 2 covers Fire TV.
- In the Amazon app the code entry must stay a visible feature, described honestly in its listing.

## Technical details
- Add 6-digit code support to the Amazon File Manager's BM Support download (resolve code via a new `/api/public/a/code/:code` that returns the existing `/api/public/a/:token` link); keep it Amazon-flavor only, Google unchanged.
- Codes: new table with hashed code, transfer id, expiry, used_at; atomic attempt limits.
- Enabler phone and Windows: "Send installer" reuses the existing ADB install path; both change together.
- New Install Guides tab; code issuance through an authenticated server function.
