# BM Player 6.95 — Amazon and Android

- Version code: 506
- Package: `uk.bmsupport.player`
- Shared APK for Amazon Fire TV, Android TV and Android phones.
- Adds a five-second illustrated Christmas opening with festive music, the BM Player title and “Merry Christmas from our family to yours.”
- The Christmas opening plays every year from 1 through 25 December inclusive; the normal opening returns automatically on Boxing Day.
- Both opening films are bundled for offline playback. Retains the restored EPG layout and latest guide, reminder and playback fixes.

## Release status

Built, signed and live. The public updater reports 6.95 and serves the verified APK byte for byte. BM Player 6.95 is the only current Android/Amazon build.
Physical-device verification is unavailable because no device is connected.

## Verification

- All 486 native tests passed, zero failures or errors.
- Christmas boundary tests cover 30 November, 1 December, 25 December, Boxing Day and later years.
- APK signature verified; permanent BM signer SHA-256: `55282dc68b2108392a5ec0e8fe5660da74b82d7f371c029a79f6037d0be39f62`.
- Package/version verified: `uk.bmsupport.player`, 6.95 / 506.
- ZIP integrity verified; bundled Christmas video SHA-256 matches the approved message version exactly.
- File size: 60,740,442 bytes.
- APK SHA-256: `be1ebc4020eca6dfb3523e917e9f61d0dc4d5159b2390ce10f7caad672502849`.
- Live download SHA-256 matches the signed build exactly.
- Retained APK pointer: `BM-Player-6.95.apk.asset.json`.
- R8 mapping retained privately for crash diagnostics.
