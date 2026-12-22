# BM Player full-colour themes

## Goal
Carry the selected theme's colours throughout BM Player, with noticeably matching menus and panels—not just a coloured outline on Home. Apply the same look across Android/Amazon, Windows and Mac.

## Confirmed starting point
- Themes already provide a validated accent colour.
- Android saves that colour through PlayerTheme; MainActivity currently defines a fixed navy background/card palette and applies the theme accent to Home tiles.
- The shared Windows/Mac theme helper sets the accent on the Home screen. Desktop menus use shared colour variables, providing an app-wide styling entry point.

## Appearance
- Build a coordinated dark palette from the selected accent: background, menu surface, raised panel, border, selected fill and focus outline.
- Give menus and panels a clearly visible theme tint while keeping them dark enough for comfortable viewing. Pink themes produce rose-toned panels; blue themes produce blue-toned panels; gold themes produce warm bronze-toned panels.
- Apply matching colours to headers, category drawers, tabs, buttons, switches, guide selections, progress bars, settings cards and dialogs.
- Keep the chosen Home picture and its Light/Medium/Strong shading choice unchanged. Do not spread the Home picture onto every screen.
- Preserve film/series artwork, full descriptions and their existing layout. Playback remains uncoloured; only its controls and menus receive the theme styling.
- Keep warnings, errors and connection-status colours distinct from decorative theme colours.
- Use readable text on selected buttons, including pale pink and gold themes; retain obvious remote/keyboard focus outlines.

## Implementation order
1. Create equivalent palette derivation helpers for Android and the shared Windows/Mac player, using the existing theme accent rather than requiring new theme records.
2. Apply the palette app-wide instead of restricting it to Home. Switch colours immediately after a successful theme selection; retain the saved selection across openings.
3. Update shared menu builders and individual screens that currently bypass the shared colours. Include native dialogs, guide/drawer selections and both playback-control presentations, without altering playback or navigation behaviour.
4. Reset every derived colour to the standard palette when Standard is selected or the theme is retired. Retain existing offline behaviour for the saved choice.
5. Verify representative pink, blue, red, gold and muted themes, alongside Standard, before packaging updates.

## Technical details
- Android: extend PlayerTheme's colour handling and use a shared palette across MainActivity and other native UI owners; do not modify player engines or session logic.
- Windows/Mac: extend theme.cjs and apply derived semantic variables at the shared renderer root, including dialogs; remove theme-conflicting hard-coded decorative colours only where needed.
- Keep contrast safeguards equivalent on both platforms: normal text at least 4.5:1, large text and focus indicators at least 3:1 against adjacent backgrounds.
- No database changes or new image generation are required for this plan; use existing accent values and theme pictures.

## Checks
- Add palette tests for invalid/missing accents, pale and dark colours, contrast safeguards, and reset to Standard.
- Run existing theme tests and the relevant Android/desktop suites.
- Inspect Home, Live TV guide/drawers, Sports Guide, Films, Series, saved lists, Settings and dialogs with several theme colours.
- Check theme switching and reopening, no leftover tint after Standard, unchanged artwork and full descriptions, and remote/keyboard focus.
- Check playback-control appearance without changing stream behaviour. Physical-device checks must be reported separately from automated checks.

## Delivery
After implementation and checks, package updated Android/Amazon, Windows and Mac players using their existing signed release paths. A website publish alone does not update installed players. Report any packaging or physical-device verification that remains unavailable rather than claiming it was checked.
