# Christmas portal picture previews

## Goal and approval boundary
Create visible design previews of Christmas-themed still pictures for the Staff Portal Home and Customer Portal Home. This approval authorizes making previews only—not replacing pictures in the app or publishing changes. Present the previews and wait for a separate design approval before applying anything.

## Confirmed scope
- Home screens only; other portal pages and the public website stay unchanged.
- Still pictures, not looping videos.
- Preserve the existing scenes, people, picture dimensions, page layout, greeting, controls, Working Status and subscription information.
- The existing Home decoration uses the UK calendar for 1–31 December every year. Any later approved picture replacement must follow the same dates. On 1 January, restore the exact original pictures currently displayed and remove all Christmas effects; do not generate replacement normal pictures. Keep the originals untouched.

## 1. Prepare two visual directions
Create four picture drafts total: a staff and customer version for each direction, using the existing portal pictures as references.

### A. Cosy Christmas
Warm golden fairy lights, a decorated Christmas tree, tasteful red-and-gold ornaments, greenery and a few wrapped presents. Keep the office recognisable in the staff picture and the original customer scene recognisable in the customer picture. Decorations should belong naturally in each scene rather than cover people or compete with the greeting.

### B. Winter Wonderland
Soft blue-and-silver lights, frosted greenery and a Christmas tree with restrained silver decorations. Add a winter atmosphere where the original setting supports it, without changing the scene into an unrelated landscape or hiding important subjects.

Do not add generated text or change the BM Support logo. Keep the lower greeting area visually calm and readable.

## 2. Show the ideas in the portal design
Show the actual generated pictures in chat, not just written descriptions. Present both directions side by side with clear labels. Include a Staff Home and Customer Home layout preview for each, so the pictures can be judged in their real positions rather than only as isolated images. Use clearly labelled sample account details, never private customer or staff data.

Show desktop previews plus a phone-sized comparison of both directions to check cropping. Keep the existing snow and lights represented without adding decoration elsewhere.

## 3. Stop for design approval
Ask which direction the owner prefers, or what should change. Do not apply a draft to either portal, alter portal logic, or publish. Any requested revisions remain preview-only until the owner approves the final pictures.

## Checks for the previews
- Existing scenes and people remain recognisable; no distorted faces, hands or decorations.
- Greeting remains readable over each picture.
- Desktop and phone crops keep the main subjects visible.
- Staff and customer previews retain their respective sidebar contents and current layout.
- No private account information appears.
- In the later implementation, verify 30 November and 1 January show the exact original pictures without Christmas effects, and 1–31 December show the approved festive pictures. Check an open page crossing the date boundary as well as a fresh opening.

## Technical details
- Current Home presentation: `src/components/app/PortalHome.tsx`.
- Current source pictures: `src/assets/member-hero.jpg` and `src/assets/staff-portal-hero.jpg`.
- Existing seasonal effects: `src/components/app/PortalChristmasEffects.tsx`; UK December timing: `src/lib/portal-christmas.ts`.
- After plan approval, use the Lovable media CLI for image edits, preserving each source picture's composition and aspect ratio. Check generation costs before rendering; ask separately if spending approval is required.
- Create isolated visual mock-ups, not changes to the protected portal routes. No sign-in, stored-data, ticket, video-call or payment changes are part of this work.
