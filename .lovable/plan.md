# Staff connections using the customer's TV code

## Customer and staff journey

1. The customer installs and opens BM Remote Helper on their TV. They can install it through BM Support Installer, Downloader or BM Support File Manager. Change the Helper so it opens directly to its six-digit code and “Read this code to BM Support”, without making remote-control setup a prerequisite.
2. The customer reads that code to a member of staff. They do not need to run BM Support Installer, create a ticket, open an order or enter the installer's separate confirmation reference.
3. Admin, management and staff get a **Connect with a code** screen in the Staff Portal. They enter the six-digit TV code and can optionally add the customer's username for the connection log.
4. A valid code opens the existing TV screen-sharing and remote-control page. The customer still has to press **Allow** and then **Start** on the TV before staff can see it.
5. The code screen also offers **Set up remote control** as an optional secondary action. Staff can view the TV without it; remote buttons become available only after the TV's required control setup is complete. BM Support Installer remains available for Fire TV setups that the Helper cannot complete alone.
6. The existing End controls finish the session. A later connection needs a fresh TV code.

## Access and existing behaviour

- Allow direct code connections for the existing TV-remote roles: **admin, management and staff**. Moderators and customers remain excluded.
- Keep the full TV Remote overview, global request list and Owner Tools session history admin-only. Management and staff see the direct code-entry screen, not the admin overview.
- Show the Staff Portal TV action to admin, management and staff. For management and staff it leads to **Connect with a code**; admin retains the existing overview as well.
- Let management and staff open an unlinked direct session after claiming its code. Keep pending global-request answering admin-only, and keep all order- and ticket-linked sessions on their existing scoped pages.
- Preserve the current safeguards: six-digit hashed codes, 10-minute code expiry, one staff claim, wrong-attempt throttling, server-side role checks, customer consent, session expiry and connection-event logging.
- Treat BM Support Installer as optional for a direct connection. Helper-only installations support code pairing and screen viewing after consent; missing remote-control setup must not block the code or screen viewing.
- Do not promise silent, fully automatic remote control from one fresh app install. Android requires customer approval for accessibility/app-install permissions, and newer Fire OS versions block the self-ADB method; retain the existing guided setup and Installer fallback for those cases.
- Leave BM Support Installer, ticket/order setup, installer PINs and confirmation references unchanged. BM Remote Helper needs a small code-first interface change and a new signed release.

## Technical changes

- Update `src/lib/tv-remote.ts`: direct code access uses the existing TV-remote role list, while `canOpenTvRemoteOverview` remains admin-only.
- Update `src/routes/_authenticated/_approved/tv-remote.tsx`: provide a code-only view for management/staff and retain the admin overview.
- Update `src/routes/_authenticated/_approved/tv-remote_.$sessionId.tsx`: permit valid unlinked direct sessions for the TV-remote roles without opening pending global requests or changing linked-session redirects.
- Update `src/components/app/StaffPortalTabs.tsx`: expose the TV action to the three permitted roles with wording that distinguishes code connection from the admin overview.
- Update `tv-remote-helper/app/src/main/java/uk/bmsupport/remote/MainActivity.java`: show the pairing code immediately and move the existing control setup behind an optional action, retaining the current consent and session-service flow.
- Keep BM Remote Control as the existing signature-linked control component; do not merge it into the Helper or bypass Android/Fire TV permission controls.
- Reuse `claim_tv_pair_code`, `RemoteSession` and the existing TV Helper pairing/consent endpoints. No database migration or new secret is needed.
- Bump the Helper version, run its native tests, build and sign the next APK with the permanent BM key, and publish it through the existing Helper download/update route after verification.

## Verification

- Update `tests/tv-remote.test.ts`: admin, management and staff can connect by code; moderators, customers and signed-out users cannot.
- Extend `tests/tv-screen-share.test.ts`: the overview stays admin-only, linked order/ticket destinations stay unchanged, and direct unlinked sessions remain separate from pending global requests.
- Add focused route/component checks for role-specific navigation and for staff seeing only the code-entry screen.
- Add native Helper checks proving a fresh installation shows the code before remote-control setup, the optional setup action remains reachable, and the existing Allow/Start consent flow is unchanged.
- Exercise controlled browser journeys for both preparation routes: a code from a Helper installed by BM Support Installer and a code from a Helper-only installation through Downloader or BM Support File Manager. Staff enters the six-digit code, the existing claim succeeds and the session screen opens; invalid/expired codes show the existing error. Verify customer consent remains required and missing remote-control setup does not prevent screen viewing. Do not use a real customer's TV or session.
- Run the focused tests, the project's test command and the platform build check; verify the signed Helper APK's package, version, signature and served bytes. A final physical Android TV/Fire TV check remains separate because no customer device is available here.
