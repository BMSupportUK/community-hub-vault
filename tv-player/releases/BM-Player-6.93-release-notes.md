# BM Player 6.93 — Amazon and Android

- Version code: 504
- Package: `uk.bmsupport.player`
- One shared APK supports Amazon Fire TV, Android TV and Android phones.
- EPG sits on the left with the channel preview and programme details in a separate right sidebar.
- On phones, the Guide tab retains the preview alongside the EPG.
- Existing category, reminder and preview/full-screen playback behaviour is retained.

## Release status

Prepared and signed for release only. The live updater was verified to remain on 6.92; do not change the current download until release is requested.
Physical-device playback and layout checks remain outstanding because no device is connected to the build environment.

## Verification

- Full native test suite: 481 passed, zero failed, zero skipped.
- Release APK signature matches the permanent BM signing key (v1 and v2 verified).
- Packaged version: 6.93 / 504; minimum Android API 23; ARMv7 and ARM64.
- APK ZIP integrity verified; retained asset readback is byte-identical to the signed output.
- File size: 51,527,559 bytes.
- SHA-256: `1e12ecd408e4350fa49ff42ac061103664876ec9aa3e50ecd8b402e9ed84a739`.
- Retained APK pointer: `BM-Player-6.93.apk.asset.json` in this directory.
- R8 crash mapping retained in private project release metadata, not a public asset.