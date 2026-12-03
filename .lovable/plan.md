# "Send installer to my TV" button using the BM Player device link

## The idea
BM Player is already on the TV and already linked to the customer's account. It can already install its own updates. So the website can tell that linked TV to fetch and install our installer. No Downloader, no store app, no debugging settings.

```text
Website "Send to TV" --> linked BM Player on TV --> downloads installer from bmsupport.uk --> Android asks "Install?" --> Done
```

## What the customer sees
1. On the website, Link Device page: each linked TV gets a "Send installer" button.
2. Within a few seconds, a pop-up appears in BM Player on the TV: "BM Support wants to install BM Direct Install. Install / Cancel".
3. They press Install. The TV's own installer asks them to confirm once, then it installs and opens.
4. The website shows "Sent" → "Installing" → "Installed" (or "Cancelled").

## Rules
- Only the account owner (or staff on their behalf) can send, and only to a TV linked to that account.
- Only our own installer is offered, never any other file.
- Nothing installs without the customer pressing Install on the TV.
- Each send expires after 15 minutes if not accepted.

## Limits
- The TV needs BM Player installed and linked first, so it doesn't help a brand new TV. Those still use the phone/PC route or Downloader.
- The first time, Android may ask to allow "Install unknown apps" for BM Player. The pop-up shows how.
- Needs a new BM Player release on the TV before the button works.

## Technical details
- New table `player_install_requests` (device_id, profile_id, app key, status, expires_at) with grants and RLS: owners and staff create for verified owned devices; reads limited to owner/staff.
- Player picks requests up on its existing check-in with `/api/public/player` (device-token authenticated) and reports status back; no client-supplied identity.
- BM Player reuses its existing self-update PackageInstaller path to install the Direct Install APK from `/api/public/direct-install-apk` (logged via `logDownload`).
- Button added in the shared PlayerDeviceLinkSection; Android player change ships as a new versioned APK.
