# BM Player 6.99 — Amazon and Android

- Version code: 510
- Package: `uk.bmsupport.player`
- Poster, guide-logo and announcement picture caches are size-capped, half-size on boxes with 1.7 GB of memory or less, halved when full-screen playback opens and released on Android low-memory warnings (follows the Fire TV low-memory closure in ticket 6506330b).
- Parsed playlists and the capped film-details list are dropped only on critical memory warnings and re-read from the saved files.
- Announcement pictures no longer accumulate without limit; all picture/list loader queues stop when their screen is destroyed.

## Verification

- All 495 native tests passed, zero failures or errors.
- Signed with the permanent BM key (SHA-256 `55282dc68b2108392a5ec0e8fe5660da74b82d7f371c029a79f6037d0be39f62`).
- Package/version verified: `uk.bmsupport.player`, 6.99 / 510. File size 60,741,331 bytes.
- APK SHA-256: `aafca6bf69fec556669c3cd81fa47860adc10bb92e1343902767cb910454ae17`; live download matches.
- Not verified on a physical device; memory use on a Fire TV is unmeasured.
