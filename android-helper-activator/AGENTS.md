# Android Helper Activator
- This standalone phone app activates BM Remote Helper and BM Remote Control on an explicitly selected private-network Device; never add Installer PINs, ticket/order handoffs, reference codes or staff-session claims.
- Reuse the proven AdbClient authorization behavior unchanged: resend the local RSA key on later AUTH requests and keep the connection open while the customer approves debugging.
- Install Helper from `/api/public/remote-helper-apk`, extract its bundled `assets/control.apk`, push both over ADB and verify Helper, Control and Accessibility before showing success. The customer still gives staff the six-digit Helper code and approves screen sharing.
- Keep one visible setup stage at a time, use customer-facing "Device" wording, and never claim physical-device verification from unit tests or simulated checks.
- Sign releases with the permanent BM key without hardcoding its password. The Android ticket column alone has a QR code; Windows and Mac remain clickable links only.
- The public Android download uses the fixed asset pointer and logged range-preserving proxy shared with computer Activators. Existing Installer projects and ticket channel/realtime code stay unchanged.
