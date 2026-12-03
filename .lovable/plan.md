# One-button "Send installer" from phone or PC

## How it works
The TV needs no app first. The customer's phone or Windows PC sends our installer to the TV over home Wi-Fi, using BM TV Enabler.

```text
Phone / PC (BM TV Enabler)  --home Wi-Fi-->  TV  -->  installer opens on the TV
```

## What the customer does
1. **On the TV (one time):** turn on Developer options and debugging. The website shows picture steps for Fire TV and Google TV.
2. **On the phone:** scan the QR on the website to get BM TV Enabler. Windows users download the PC version.
3. **In Enabler:** enter their PIN, then pick their TV from the list.
4. **Press "Send installer".** The TV asks "Allow debugging?" once, and they press Allow.
5. The installer goes onto the TV and opens by itself, ready for their website code.

## What changes
- Enabler (phone and PC): a big "Send installer" button on the first screen after the PIN, so they skip the full setup wizard.
- It shows progress ("Connecting to TV…", "Sending…", "Installed") and a clear message if the TV isn't found or Allow wasn't pressed.
- If the installer is already on the TV, it updates it instead.
- Website: a simple "Get the installer on your TV" page in Install Guides with the steps, the QR and a short video for each TV type.
- Every send goes into the download log so staff can see it.

## Limits
- Phone or PC must be on the same Wi-Fi as the TV.
- iPhone can't run Enabler, so those customers use a Windows PC.
- Mac isn't covered (Mac Enabler is parked).

## Technical details
- `tv-enabler/` and `windows-tv-enabler/` change together: a new quick action reusing the existing ADB SYNC push and `pm install -r` path with the APK from `/api/public/direct-install-apk`, then `am start` its launcher activity.
- Uses the existing PIN login and `logDownload`; no new tables.
- New Install Guides section; existing `/di/$code` links unchanged.
- New versioned Enabler releases for phone and Windows.
