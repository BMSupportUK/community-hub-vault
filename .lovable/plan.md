# Staff connections using the customer's TV code

## Customer and staff journey

1. The customer makes one customer-facing download—BM Remote Helper—through BM Support Installer, Downloader or BM Support File Manager, then opens it on the TV.
2. The Helper keeps a control-first guided setup. On Android/Google TV it installs or opens the existing BM Remote Control component and takes the customer through the required app-install and accessibility approvals. On supported Fire TVs it offers the existing remote-control activation; on Fire OS versions that block self-activation, it clearly directs the customer to BM Support Installer instead of pretending control is ready.
3. The new direct-connect journey does not offer **Skip – screen share only**. The six-digit code and **Read this code to BM Support** appear only after the Helper has verified remote control is enabled.
4. The customer reads the code to a member of staff. They do not need to create a ticket, open an order or enter the installer's separate confirmation reference.
5. Admin, management and staff get a **Connect with a code** screen in the Staff Portal. They enter the six-digit TV code and can optionally add the customer's username for the connection log.
6. A valid code opens the existing TV screen-sharing and remote-control page. The customer still presses **Allow** and then **Start** on the TV before staff can see or control it.
7. Staff can then use the existing remote buttons as well as view the screen. The existing End controls finish the session; a later connection needs a fresh TV code.

## Access and existing behaviour

- Allow direct code connections for the existing TV-remote roles: **admin, management and staff**. Moderators and customers remain excluded.
- Keep the full TV Remote overview, global request list and Owner Tools session history admin-only. Management and staff see the direct code-entry screen, not the admin overview.
- Show the Staff Portal TV action to admin, management and staff. For management and staff it leads to **Connect with a code**; admin retains the existing overview as well.
- Let management and staff open an unlinked direct session after claiming its code. Keep pending global-request answering admin-only, and keep all order- and ticket-linked sessions on their existing scoped pages.
- Preserve the current safeguards: six-digit hashed codes, 10-minute code expiry, one staff claim, wrong-attempt throttling, server-side role checks, customer consent, session expiry and connection-event logging.
- Full staff control is required before issuing a direct-connect code. A Helper-only installation cannot offer control until its required device permissions are completed; newer Fire OS versions still require BM Support Installer on another device.
- Do not promise silent, fully automatic remote control from one fresh app install. Android requires customer approval for accessibility/app-install permissions, and Fire OS security restrictions cannot be bypassed.
- Leave BM Support Installer, ticket/order setup, installer PINs and confirmation references unchanged. BM Remote Helper needs a focused full-control interface change and a new signed release.

## Technical changes

- Update `src/lib/tv-remote.ts`: direct code access uses the existing TV-remote role list, while `canOpenTvRemoteOverview` remains admin-only.
- Update `src/routes/_authenticated/_approved/tv-remote.tsx`: provide a code-only view for management/staff and retain the admin overview.
- Update `src/routes/_authenticated/_approved/tv-remote_.$sessionId.tsx`: permit valid unlinked direct sessions for the TV-remote roles without opening pending global requests or changing linked-session redirects.
- Update `src/components/app/StaffPortalTabs.tsx`: expose the TV action to the three permitted roles with wording that distinguishes code connection from the admin overview.
- Update `tv-remote-helper/app/src/main/java/uk/bmsupport/remote/MainActivity.java`: retain control setup before the code, remove the skip-control route from this full-control journey, explain the guided permission steps in customer wording, and show the code only when `Control.enabled()` succeeds. Keep the existing consent and session-service flow.
- Keep BM Remote Control as the existing signature-linked control component bundled into the Helper installation flow; do not merge its package into the Helper or bypass Android/Fire TV permission controls.
- Reuse `claim_tv_pair_code`, `RemoteSession` and the existing TV Helper pairing/consent endpoints. No database migration or new secret is needed.
- Bump the Helper version, run its native tests, build and sign the next APK with the permanent BM key, and publish it through the existing Helper download/update route after verification.

## Verification

- Update `tests/tv-remote.test.ts`: admin, management and staff can connect by code; moderators, customers and signed-out users cannot.
- Extend `tests/tv-screen-share.test.ts`: the overview stays admin-only, linked order/ticket destinations stay unchanged, and direct unlinked sessions remain separate from pending global requests.
- Add focused route/component checks for role-specific navigation and for staff seeing only the code-entry screen.
- Add native Helper checks proving a fresh installation shows guided control setup rather than a code, no skip-control route issues a code, the code appears only after control is verified, and the existing Allow/Start consent flow is unchanged.
- Exercise controlled browser journeys using Helpers installed through BM Support Installer and through Downloader/BM Support File Manager: incomplete control setup shows no code; completed setup produces a code; staff enters it, the existing claim succeeds and the remote session opens. Invalid/expired codes show the existing error, and customer consent remains required. Do not use a real customer's TV or session.
- Run the focused tests, the project's test command and the platform build check; verify the signed Helper APK's package, version, signature and served bytes. A final physical Android TV/Fire TV check remains separate because no customer device is available here.
