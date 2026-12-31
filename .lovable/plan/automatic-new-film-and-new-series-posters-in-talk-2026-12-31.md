# Automatic new-film and new-series posters in Talk

## What you will see
- Two new Talk channels: **New Films** and **New Series**.
- Both are visible only to Admin, Management, Staff, Moderator and current Subscriber roles. Member, Non-subscriber, Guest and other roles get no access. Existing pending/banned restrictions remain.
- Each genuinely new film or series gets an automatic post with its provider poster, title and available year/category information.
- New episodes of existing series also appear in **New Series**, using the series poster and a clear **New episodes added** label with season/episode details. Group episodes found together into one post per series.
- Changed descriptions/posters alone create no announcement. BM Player’s Recently Added series category remains new series only; this change is for Talk announcements.
- Each automatic post disappears seven days after it was posted. Other messages are left untouched; neither channel is cleared as a whole.

## Implementation order
1. Create the two channels and their explicit role permissions. Enforce access on the server as well as in the channel list and direct links. Retain existing staff/subscriber posting permissions; label generated posts clearly as automatic rather than attributing them to a real staff member.
2. Establish a complete initial baseline of Movies, Series and existing episodes for each series. Do not flood the channels with the existing catalogue or the 50 entries seeded for the player's Recently Added category. Store a durable record of content already seen so returning IDs, retries and changed metadata cannot generate duplicate posts.
3. Add one hourly check of the provider's Movies and Series catalogue. Compare validated, successful catalogue reads against the baseline and create posts for newly discovered films, series and verified new episodes. Compare actual episode identities, not just the provider’s modification date. Newly discovered series get one new-series post rather than a second post announcing all their existing episodes. Exclude adult content from these shared channels. Use the provider's existing poster artwork, not generated pictures, and never include playlist credentials or stream addresses in messages.
4. Give automatic posts their own seven-day expiry. Hide them at expiry and remove only those expired automatic messages during cleanup, retaining deduplication records. Reuse existing image rendering where possible and keep any changes to Talk narrowly limited to this feature.
5. Test both channels, role access, new-content detection, automatic posting and expiry before publication.

## Confirmed existing behaviour to account for
- Talk already uses `chat_channels`, `channel_permissions` and `chat_messages`; channel and message reads use `can_in_channel`.
- The permission helper grants Admin/Management access and checks explicit permissions for other roles. Subscriber access must remain based on the current role, not a stored snapshot from when a post was created.
- The existing hourly `cleanup_old_chat_messages()` deletes unpinned messages older than 24 hours outside Welcome and Rules. Exempt the two new channels from that one-day cleanup so posters survive for seven days and other messages in these channels are untouched. Keep every other channel's cleanup unchanged.
- `player-recently-added.server.ts` tracks series IDs without promoting episode or metadata changes, but its first baseline seeds 50 existing entries. Use a separate announcement baseline rather than treating those seeds as new announcements.
- The Android player already reads `get_series_info` and identifies episodes by season/episode slot, falling back to episode ID or title. Reuse those identity rules for the server-side detector without altering player code.
- The existing catalogue reader supports Movies and Series metadata requests; extend its allowed actions narrowly to retrieve episode details. It does not establish the provider's own fixed upload time; hourly polling detects additions after they become available.

## Technical details
- Use an App Workflow for the hourly catalogue check and expired-post cleanup; do not introduce another cron job or browser polling loop.
- Persist baseline state, seen content IDs and announcement-to-message records in Lovable Cloud, with unique content-kind/content-ID keys and stable per-series episode identities and atomic, retry-safe message creation. Keep monitoring and deduplication records inaccessible to ordinary users.
- Scan episode details in small, resumable batches with persistent progress and limited concurrent provider requests. Prioritize series with changed provider metadata, but include a rotating full check so missing modification timestamps do not permanently hide additions. Measure catalogue size and provider response times during implementation before promising every series will be checked within one hour.
- Validate catalogue responses before advancing the baseline. A failed or suspiciously incomplete read must not trigger a mass announcement or reset known IDs. Handle each content type independently.
- Resolve a safe automatic sender representation compatible with existing message ownership and rendering. Do not impersonate a staff account or create an account by directly editing authentication records.
- Validate poster references and use existing approved image handling; missing artwork must not prevent later content from processing.
- Add only the metadata needed to identify generated messages and their expiry. Scope expiry filtering and deletion to these messages. Preserve unrelated Talk presence, unread counters, ticket channels and all video-call code.
- The hourly schedule adds 720 scheduled runs per 30-day month; with the current 30 published runs, this fits the recorded 20,000-run allowance. It starts only after publication, up to five minutes after each hour.

## Verification
- Admin, Management, Staff, Moderator and Subscriber can see both channels; disallowed roles cannot list them, open them directly or read their messages. Losing Subscriber access removes access unless another allowed staff role remains.
- Baseline creates no historical posts; a new movie and a new series each create one post in the correct channel.
- A newly added episode creates one correctly labelled series-poster announcement, listing season/episode details; multiple additions detected together are grouped.
- Episode renumbering formats, changed provider IDs for the same season/episode, metadata-only changes, duplicate IDs, repeated checks, retries and removed/reappearing IDs create no repeat announcement.
- Per-series initial baselines do not announce old episodes; temporary empty replies preserve known episodes, and new-series posts do not also create an all-episodes announcement.
- Adult titles are excluded; messages contain no credentials or stream URLs.
- A generated poster remains just before its seven-day boundary and disappears at the boundary. Cleanup deletes only expired automatic posts; manual messages and other channels keep their intended behaviour.
- Exercise poster rendering on desktop and phone, posting updates, and an already-open channel's expiry behaviour. Run the focused tests with the project's test command and resolve the latest build checks.

## Publication
After the change is checked and published, the first successful hourly run establishes the baseline. Later hourly runs announce new films, new series and new episodes, and remove expired automatic posts. No BM Player release is required.
