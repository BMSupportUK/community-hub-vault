# "Blue" BM Player theme

The theme uses the scenery from the attached picture without the Bluey characters. The user skipped the choice, so I picked the "same scene, no characters" option.

## Design
- A flat, bright cartoon style: a sky-blue sky with fluffy clouds, rolling green hills, the yellow house with the red roof and the blue house on the hill, round trees, a faint city in the distance and lilac mountains
- No characters, animals, names or logos
- The left side stays calm so the home tiles stay readable

## Steps
1. Draw the picture and show it in chat for approval
2. Once it's approved, add "Blue" to the Kids group, switched on, with a sky-blue highlight
3. It can be turned off or deleted in the Themes section like the others

## Technical details
- Generate a 1920x1080 JPG with the media CLI and save it to /mnt/documents/bm-player-themes/blue.jpg for review
- Once approved, copy it to public/player-themes/blue-v1.jpg and add a CREDITS.txt line
- Insert a player_themes row: name "Blue", grp "Kids", image_path blue-v1.jpg, accent #38BDF8, enabled, sort after Puppy Garden
- No app code changes, because the existing `themes` action serves it
