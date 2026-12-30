# BM Support sports information PDF

## Deliverable
Create a standalone, customer-facing PDF information sheet with tables showing:
- Which sports and competitions customers can look for.
- The sports channel or pass to use.
- The exact Live TV category where it appears in BM Player.

Deliver the PDF as an attachment in chat. Do not change the website or BM Player.

## 1. Verify the information
- Read the service’s current Live TV catalogue and match channel names to category names. The project has an existing metadata-only catalogue reader that provides these fields.
- Cross-check sports and pass coverage against the service’s existing sports guides. Consult current official broadcaster information only where necessary to confirm coverage; distinguish regional feeds.
- Include the sports channels and passes actually present in the catalogue, not a generic broadcaster list.
- Never guess a category or promise coverage that cannot be verified. If the catalogue cannot be read, ask for a channel/category export before completing the tables.
- Use general coverage descriptions rather than promising that every match is available. Mark numbered event-only feeds clearly; customers should check the Sports Guide for the correct feed for a particular event.

## 2. Organise the tables
- Quick-start instructions: open BM Player, select Live TV, choose the listed category, then select the channel or numbered pass feed.
- Main sports-channel tables, grouped by sport or region as appropriate.
- Separate sports-pass and event-feed tables.
- Columns: Sport / competition; Channel / pass; BM Player category; Notes.
- Repeat a channel in different sport groups only where useful for finding it. Group equivalent numbered feeds and quality variants where this preserves their exact location and avoids an unnecessarily long directory.
- Add a brief note explaining that schedules, coverage and channel names can change, plus the information-check date.

## 3. Design the PDF
- Match BM Support’s existing branding with a clean, readable A4 layout.
- Keep the sheet concise, allowing multiple pages when needed rather than squeezing the tables into tiny text.
- Use clear headings, alternating table rows, repeated column headers and page numbers.
- Include bmsupport.uk as the website reference. Exclude credentials, private service addresses, customer information and adult channels.

## 4. Check and deliver
- Check every listed category against the catalogue and every coverage claim against its source.
- Generate the PDF, extract its text to check completeness, and render every page for visual inspection.
- Fix clipped cells, overlapping text, awkward page breaks or unreadable type before delivery.
- Save the finished file in Files and attach it in chat. State any remaining coverage uncertainty rather than presenting it as confirmed.

## Technical details
Use the existing metadata-only catalogue access and sports-guide sources without changing application code or stored data. Generate the standalone PDF with Python ReportLab; use PDF text extraction and rendered page images for quality checks. Keep temporary scripts and inspection images outside the project; save only the final customer deliverable in Files.
