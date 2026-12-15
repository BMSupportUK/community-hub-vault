# Helper Activator
- This standalone module packages Windows and universal Mac from the same main/preload/renderer/workflow; do not modify the existing Installer for its behaviour.
- Stage only the shared Installer core/discovery modules under `windows-tv-enabler/`; reuse their approved private-IP ADB setup, never ticket/order reporting or PIN login.
- Activation requires explicit Device selection/address and on-Device debugging approval; verify helper, control and Accessibility before presenting success. Pairing addresses must share the same private IP.
- Electron exposes only scan, pair and activation through a trusted-frame, single-flight bridge. Keep private ADB keys in per-app userData, isolate the ADB server port and never ship credentials.
- Builds run under /tmp; deliver unsigned Windows EXE and ad-hoc signed universal Mac ZIP, retaining first-use warnings. Never claim physical-device verification from simulations.
- Use `build.cjs` for staging and `finish.cjs` for strict Mach-O merging, ad-hoc signing and NSIS packaging; reject unexpected cross-architecture resource differences so both Mac CPUs receive identical app logic.
- TicketHelperSetupTabs keeps the existing ticket setup mounted while customers view downloads; download actions never claim sessions or confirm readiness because these Activators do not report legacy ticket checks. Android lives in `android-helper-activator/`; only its column has a QR code, while Windows/Mac remain clickable links.
- Website downloads use immutable release asset pointers through fixed, logged, range-preserving public handlers; only public release binaries are served, keeping customer data and desktop secrets out of downloads.
