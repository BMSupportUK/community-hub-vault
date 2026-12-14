# Christmas effects for the portal homes

## Scope
Add gentle falling snow and a string of Christmas lights along the top edge of the staff and customer portal home pages only. Keep the existing pictures, colours, layout, wording and buttons unchanged. Exclude the public welcome page, other pages and BM Player.

Run automatically every year from 1 December through 31 December using UK dates. Remove the effects on 1 January without requiring an update.

## 1. Image previews first
Prepare a staff-home image preview and a customer-home image preview showing the proposed snow and lights over the existing design. Use sample details rather than exposing private account information. Include a phone-sized preview so the decorations can be reviewed on a small screen.

Keep the snow sparse and slow, with softly glowing lights rather than flashing bulbs. Keep decorations clear of important text and controls.

Present the images for approval and stop there. Approval of this plan authorizes preparing the previews, not changing the live site's appearance. Apply the effects only after the owner approves the images.

## 2. Add the approved effects
Use one shared decorative layer for both portal homes. Decorations must not intercept clicks, cover dialogs or the lock screen, change page dimensions or create extra scrolling.

Keep the effect lightweight on phones. Provide a pause control for motion and respect reduced-motion preferences by showing static lights without falling snow. Stop animation while the page is hidden.

## 3. Automatic annual timing
Use a shared UK-calendar date check. Recheck when the date changes and when the browser returns to the page so an open home page switches correctly at the December and January boundaries.

## 4. Verification
- Test inactive on 30 November, active on 1 December and 31 December, and inactive on 1 January across multiple years.
- Check both portal homes at desktop and phone sizes.
- Check that buttons, scrolling and dialogs remain usable and that leaving Home removes the effects.
- Check reduced motion, pausing, browser return and the locked state without exposing protected content.
- Confirm public pages and BM Player remain unchanged.

## Technical details
The shared home presentation is `src/components/app/PortalHome.tsx`, which accepts a staff flag. Attach the decorative layer there rather than to the global site layout. Add semantic Christmas colour tokens in `src/styles.css`; use lightweight CSS/SVG decoration and a bounded number of snowflakes rather than a video or animation library. Keep browser-dependent date updates safe for server rendering. Use the project's existing `bun run test` conventions for the annual date rule. No stored-data or payment changes are required.