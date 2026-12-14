# Staff connections using the customer's TV code

## Customer and staff journey

1. The customer runs BM Support Installer as they do now. When setup finishes, BM Remote Helper on the TV shows its six-digit code and the message “Read this code to BM Support”.
2. The customer reads that code to a member of staff. They do not need to create a ticket, open an order or enter the installer's separate confirmation reference.
3. Admin, management and staff get a **Connect with a code** screen in the Staff Portal. They enter the six-digit TV code and can optionally add the customer's username for the connection log.
4. A valid code opens the existing TV screen-sharing and remote-control page. The customer still has to press **Allow** and then **Start** on the TV before staff can see or control it.
5. The existing End controls finish the session. A later connection needs a fresh TV code.

## Access and existing behaviour

- Allow direct code connections for the existing TV-remote roles: **admin, management and staff**. Moderators and customers remain excluded.
- Keep the full TV Remote overview, global request list and Owner Tools session history admin-only. Management and staff see the direct code-entry screen, not the admin overview.
- Show the Staff Portal TV action to admin, management and staff. For management and staff it leads to **Connect with a code**; admin retains the existing overview as well.
- Let management and staff open an unlinked direct session after claiming its code. Keep pending global-request answering admin-only, and keep all order- and ticket-linked sessions on their existing scoped pages.
- Preserve the current safeguards: six-digit hashed codes, 10-minute code expiry, one staff claim, wrong-attempt throttling, server-side role checks, customer consent, session expiry and connection-event logging.
- Leave the installer, BM Remote Helper, ticket/order setup, installer PINs and confirmation references unchanged. No native app release is required for this website access change.

## Technical changes

- Update `src/lib/tv-remote.ts`: direct code access uses the existing TV-remote role list, while `canOpenTvRemoteOverview` remains admin-only.
- Update `src/routes/_authenticated/_approved/tv-remote.tsx`: provide a code-only view for management/staff and retain the admin overview.
- Update `src/routes/_authenticated/_approved/tv-remote_.$sessionId.tsx`: permit valid unlinked direct sessions for the TV-remote roles without opening pending global requests or changing linked-session redirects.
- Update `src/components/app/StaffPortalTabs.tsx`: expose the TV action to the three permitted roles with wording that distinguishes code connection from the admin overview.
- Reuse `claim_tv_pair_code`, `RemoteSession` and the existing TV Helper pairing/consent endpoints. No database migration or new secret is needed.

## Verification

- Update `tests/tv-remote.test.ts`: admin, management and staff can connect by code; moderators, customers and signed-out users cannot.
- Extend `tests/tv-screen-share.test.ts`: the overview stays admin-only, linked order/ticket destinations stay unchanged, and direct unlinked sessions remain separate from pending global requests.
- Add focused route/component checks for role-specific navigation and for staff seeing only the code-entry screen.
- Exercise a controlled browser journey: staff enters a six-digit code, the existing claim succeeds, the session screen opens, and invalid/expired codes show the existing error. Verify the customer consent step remains required; do not use a real customer's TV or session.
- Run the focused tests, the project's test command and the platform build check. A final physical TV check remains separate because no customer device is available here.
