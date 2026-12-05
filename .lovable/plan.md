# Four new BM Player sports themes

## What you get
Four new home-screen themes, added to BM Player › Settings › Theme on Android, Windows and Mac, in a new "Sport" group:

1. **F1 Racing** – a night-race scene: a generic open-wheel race car speeding under floodlights, motion-blurred track lights, red and white accent colour.
2. **UFC** – digital illustration of two made-up fighters squaring off inside an octagon cage under bright spotlights, smoke haze and a crowd in shadow, red accent colour.
3. **Cricket: England v Australia** – a packed Test match ground on a sunny day, batter at the crease, English and Australian flags in the crowd, green accent colour.
4. **Professional Boxing Fight** – digital illustration of two made-up boxers trading punches in a championship ring under a spotlight, gold accent colour.

All four are digital illustrations, and the UFC and boxing ones show fighters. No real fighters, drivers, players, team logos, or the F1/UFC trademarks appear in the pictures. That keeps the themes safe to offer to everyone.

## Approval first
1. I make one picture for each theme and show you all four in chat.
2. You approve each one, or tell me what to change. I only change the ones you mention.
3. Only the approved pictures go into the apps. Nothing reaches customers before you approve.

## After approval
- Each theme appears in the Themes section of the BM Player dashboard, switched on, and you can switch it off or delete it there like the others.
- The home-screen layout stays the same. Only the background picture and the highlight colour change, and the usual Light/Medium/Strong shading still applies.
- The apps pick up the new themes on their next check, so there's no app update needed.

## Technical details
- Generate 16:9 1920×1080 JPGs with the media CLI, keeping the middle-left clear for home tiles; save as `public/player-themes/{f1-racing,ufc,cricket-eng-aus,boxing}-v1.jpg` and add lines to CREDITS.txt.
- Insert four `player_themes` rows (name, grp "Sport", image_path, hex accent, enabled true, sort after existing rows) via a data insert. No schema change.
- Served by the existing device-token `themes` action; `theme.cjs` and Android `PlayerTheme.java` already accept `bmsupport.uk/player-themes/` pictures, so no app code changes.
- Pictures only go live on the website after you publish.
