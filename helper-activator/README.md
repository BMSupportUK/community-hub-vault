# BM Helper Activator
Separate Windows and Mac applications, independent of BM Support Installer. No Installer PIN, website reference, order or ticket is needed.

1. Run this app on a computer on the same home network as the Device.
2. Choose the Device type and follow the debugging instructions.
3. Find/select the Device or enter its local address. Android Wireless debugging may also require the Device's Wi-Fi pairing code.
4. Press Activate BM Remote Helper and approve debugging on the Device. The app installs missing Helper/control parts, enables control and verifies real Device settings.
5. Read Helper's six-digit code to staff and approve the screen-sharing prompt on the Device. The Activator does not claim the code or start a staff session.

Windows: unsigned; Windows may show an unknown-publisher warning. Do not disable security software. Mac: right-click the extracted app and choose Open; managed devices may block unsigned apps. Do not disable system security. No Apple Developer ID/notarization is provided.

The Device's debugging switch must be enabled by the customer. Do not expose debugging ports through a router. Existing ready Devices skip installs and permission changes. Original Installer PIN/ticket/order flows remain unchanged.

Build: `bun helper-activator/build.cjs` stages and packages Windows and both Mac architectures under /tmp; provide BM_MAC_ADB pointing to Google's Darwin platform-tools adb. Finish Windows NSIS and universal Mac merge/sign/ZIP using the packaging outputs. Run tests with the project's test script and changed-file selection.
