# Move automatic films and series into New Content

## Goal

Keep the existing New Content page as the home for everything newly added:

- Welcome
- New Channels
- New Categories
- Movies
- Series

New Channels and New Categories remain separate, as chosen. Movies and Series move out of Talk and become their own New Content tabs. The Home/Welcome tab gets its own overall counter, and each content tab shows a number for its current items.

## Current state

- New Content currently has Welcome, New Channels and New Categories tabs. Welcome has no counter; the channel and category tabs already show total post counts.
- New Films and New Series are Talk channels containing automatic posters. They currently hold 2 active film posters and 21 active series posters, with no ordinary chat messages.
- The existing hourly workflow checks for new films, genuinely new series and newly added episodes. Posters expire individually after seven days.
- Poster access is limited to admin, management, staff, moderators and current subscribers. Other roles must not gain access when the posters move.

## Changes

### 1. Add Movies and Series to New Content

- Add Movies and Series tabs alongside the existing New Channels and New Categories tabs; do not combine the TV posts into one tab.
- Put the selected tab in the page URL, so a tab survives refresh and can be linked directly.
- Show a count on every content tab:
  - Home/Welcome: the overall total of current items across New Channels, New Categories, Movies and Series.
  - New Channels: current channel posts.
  - New Categories: its own current category-post count.
  - Movies: current unexpired film posters.
  - Series: current unexpired new-series and new-episode posters.
- Show zero as well, rather than hiding a count when a tab is empty.
- Movies and Series use the existing poster cards, BM Player section line, seven-day expiry and View details pop-up with synopsis and cast.
- Keep the existing Welcome, channel/category management, attachments and read/unread behaviour unchanged.

### 2. Remove the two poster channels from Talk

- Remove New Films and New Series from the Talk channel lists and channel management lists.
- Send old `/home/new-films` and `/home/new-series` links to the matching New Content Movies or Series tab instead of showing a Talk room.
- Remove the poster feed and its special seven-day message from the Talk room page.
- Remove only the unread/realtime handling that existed for those two poster channels. Leave every other Talk channel, message, presence and unread behaviour untouched.

### 3. Preserve the automation and access rules

- Reuse the existing poster records, catalogue baselines, hourly checks and seven-day cleanup; do not repost historical items or restart the baseline.
- Keep the two channel rows as private storage/access anchors for the existing poster automation, but no longer expose them as Talk destinations. No database schema change is needed.
- Update workflow descriptions so they describe posting to New Content rather than Talk, without changing the schedule or adding another workflow.
- New Content subscribes to the existing private poster-update notifications so the Movies and Series lists and counts update when new posters arrive or expire.
- Users without the existing staff/subscriber access do not see the Movies or Series tabs, their counts, or their poster details. An unauthorised direct tab link returns to the ordinary New Content view.

## Technical details

- Main page: `src/routes/_authenticated/_approved/new-content.tsx`.
- Reuse the poster presentation and details dialog from `src/components/app/TalkContentPosters.tsx`, extracting the shared parts if that keeps the Talk wrapper removable without duplication.
- Reuse `talk_content_announcements`, its current role policies and the existing private `talk-content:<channel-id>` update topics.
- Update only the poster-channel branches in `home.tsx`, `HomeChannelsSidebar.tsx`, `home.$channel.tsx`, `ChannelColumn.tsx` and `talk-channel-unread.ts` needed to remove those two rooms from Talk.
- Keep the `talk-new-content` workflow ID and hourly Europe/London schedule unchanged so no duplicate schedule is registered.

## Verification

- Add focused tests for the Home/Welcome overall count, individual tab counts, zero counts, seven-day expiry filtering, Movies/Series role access, and old Talk links opening the correct New Content tab.
- Check that New Films and New Series no longer appear in Talk while all other channels and their unread badges still work.
- Check that the hourly workflow still creates film, new-series and grouped new-episode posters without duplicates.
- Run the related tests, full test suite, typecheck and build.
- Check desktop and phone layouts in the running app, including tab labels and counts. If the owner’s two-factor challenge prevents a signed-in visual check, report that limitation rather than claiming it was seen.
- Publish after the checks so the live website and hourly automation use the new destination.
