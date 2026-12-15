# BM Helper Activator
Separate Windows and Mac applications, independent of BM Support Installer. No Installer PIN, website reference, order or ticket is needed.

1. Run this app on a computer on the same home network as the Device.
2. Choose the Device type and follow the debugging instructions.
3. Find/select the Device or enter its local address. Android Wireless debugging may also require the Device's Wi-Fi pairing code.
4. Press Activate BM Remote Helper and approve debugging on the Device. The app installs missing Helper/control parts, enables control and verifies real Device settings.
5. Read Helper's six-digit code to staff and approve the screen-sharing prompt on the Device. The Activator does not claim the code or start a staff session.

Windows: unsigned; Windows may show an unknown-publisher warning. Do not disable security software. Mac: right-click the extracted app and choose Open; managed devices may block unsigned apps. Do not disable system security. No Apple Developer ID/notarization is provided.

The Device's debugging switch must be enabled by the customer. Do not expose debugging ports through a router. Existing ready Devices skip installs and permission changes. Original Installer PIN/ticket/order flows remain unchanged.

Build: `bun helper-activator/build.cjs` stages and packages Windows and both Mac architectures under /tmp; provide BM_MAC_ADB pointing to Google's Darwin platform-tools adb. Then run `bun helper-activator/finish.cjs` with `lipo`, `rcodesign`, `zip` and `makensis` on PATH to merge/sign the universal Mac app and create the Windows installer. Inspect the archives before copying downloads from `/tmp/helper-activator-build/release` into Files. Run workflow tests with `bun test --isolate helper-activator/tests/`.
