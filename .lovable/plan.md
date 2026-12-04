# Install Guide: File Manager + File Commander route (Amazon devices)

## What the customer gets
A new choice in the Direct Install wizard, step 2 (how to get the app onto the Device), placed last: **"BM Support File Manager + File Commander"**. It switches on only once our File Manager is live on Amazon (owners turn it on in Owner Tools).

Steps the customer follows, one at a time, each ticked off like the other routes:
1. **Get BM Support File Manager** – "Open on Amazon" button (on a computer: "Sign in with the same Amazon account as your Fire TV, then choose your Fire TV under Deliver to").
2. **Get File Commander** – same kind of button pointing to File Commander's Amazon page, with the same computer note. The customer presses Get on the Device themselves.
3. **Send the app to the Device** – open BM Support File Manager on the Device, press BM Support download and type the personal link shown on the page (the same 24-hour `/di/$code` link). The file lands in Download/BM File Manager.
4. **Allow File Commander to install apps** – a short guide to Fire TV Settings › My Fire TV › Developer options › Install unknown apps › File Commander › On.
5. **Install with File Commander** – open File Commander › Download › BM File Manager › tap the file › Install.
6. **Sign in on the Device** – the existing Direct Install PIN step, unchanged.

## What stays the same
- BM Support File Manager itself gets no link, button or mention of File Commander. Amazon's build still cannot install anything, so it matches what Amazon approved.
- The existing Installer, Downloader and other routes stay as they are.
- The Issued codes stages also follow this route.

## Technical details
- `DirectInstallSteps.tsx`: add a fourth or fifth sender option `filemanager`, last in the list, gated by an app setting `file_manager_route_enabled` (default off). Store listing URLs for both apps sit in app settings so they can be filled in once Amazon publishes ours.
- Website buttons use `https://www.amazon.co.uk/dp/<ASIN>`. If the customer uses BM Support Installer, it can optionally open `amzn://apps/android?asin=<ASIN>` on the Device over ADB (the customer still presses Get).
- `direct-install-navigation.ts`: add the step sequence and update navigation tests.
- `admin-installer-progress.ts`: map the route's stages; extend the existing tests.
- Rule added to `src/components/app/AGENTS.md`: the File Commander route lives on the website/Installer only, never inside the File Manager app.

## Things I can't confirm from here
- File Commander must stay on the UK Amazon Appstore and keep its install feature; if it disappears the route needs another file manager.
- Amazon's review of our app is separate; this route never ships inside it.
