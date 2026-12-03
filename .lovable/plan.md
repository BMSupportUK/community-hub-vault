# Getting the BM installer onto any TV, without Downloader or a store app

## The idea
The TV doesn't need any app first. The customer's phone or computer sends the installer to the TV over home Wi-Fi, using BM TV Enabler (phone or Windows). Downloader stays only as an extra option.

```text
Main:     Phone / PC  --home Wi-Fi-->  TV      (BM TV Enabler "Send installer")
Extra:    Downloader short code                 (only if they already have it)
```

## What the customer does
1. On the TV: turn on Developer options and debugging. The website shows step-by-step pictures for Fire TV and Google TV.
2. On the phone: scan the QR on the website to get BM TV Enabler (Windows users download the PC version).
3. Open Enabler, enter the PIN, pick the TV from the list.
4. Press "Send installer". The TV asks "Allow debugging?" once. Press Allow.
5. The installer is put on the TV and opens by itself. Done.

## What changes
- Enabler (phone and PC): a big "Send installer" button on the first screen, so customers don't need to go through the full setup wizard.
- Website: a simple "Get the installer on your TV" page in Install Guides with the steps above, the QR and a short video for each TV type.
- Downloader instructions move to a small "Already have Downloader?" section under it.

## Limits
- The phone or PC must be on the same Wi-Fi as the TV.
- iPhone can't do this (no Enabler for iPhone). Those customers use a Windows PC or Downloader.

## Technical details
- Phone `tv-enabler/` and `windows-tv-enabler/` change together: new quick action reusing the existing ADB SYNC push and `pm install -r` path with the Direct Install APK from `/api/public/direct-install-apk`, then `am start` its launcher activity.
- Uses the existing PIN login and download logging; no new tables.
- New Install Guides section; existing Downloader `/di/$code` links unchanged.
