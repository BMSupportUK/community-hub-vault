# BM Helper Activator for Android

A separate Android phone app that prepares BM Remote Helper on an Amazon Fire TV, Android TV or Google TV over the customer's home Wi-Fi. It has no Installer PIN, website code, ticket/order integration or staff-session claim.

## Customer flow

1. Choose Amazon Fire TV / Stick or Android / Google TV.
2. Follow the shown debugging instructions.
3. Select a discovered Device or enter its private IP address, with an optional debugging port.
4. Approve debugging on the Device. The app installs or updates Helper and Control if needed, enables Accessibility, verifies all checks and opens Helper.
5. Read Helper's six-digit code to staff and approve screen sharing on the Device.

For Android Wireless debugging, enter the address and port from the main Wireless debugging screen, not the separate pairing port. Devices that explicitly require wireless pairing can first be paired with the Windows or Mac Helper Activator.

## Tests

With JDK 17 available:

```bash
./run-tests.sh
```

The tests cover private-address/port validation, Accessibility preservation, Helper-code extraction, wizard gates, ADB authorization retry/file transfer, and read-only discovery.

## Signed release

Provide `ANDROID_KEYSTORE_PASSWORD` in the environment; optionally override `ANDROID_KEYSTORE_PATH`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. Never write the password into the project.

```bash
export JAVA_HOME=/path/to/jdk17
export ANDROID_HOME=/path/to/android-sdk
./gradlew testDebugUnitTest assembleRelease
```

Output: `app/build/outputs/apk/release/app-release.apk` (`uk.bmsupport.helperactivator`, version 1.0.1 / versionCode 2). Upload the signed APK as `android-helper-activator/android-1.0.1.asset.json`; the website serves that exact asset through `/api/public/helper-activator/android`.
