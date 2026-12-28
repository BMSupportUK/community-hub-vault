# BM Player Recently Added categories

## Recommendation

Yes—this is worth adding. It gives customers a quick way to find new content, provided Series means genuinely new series rather than series with new episodes.

## Product behaviour

- Add a separate **Recently Added** category to **Movies** and **Series** on Android/Amazon, Windows and Mac.
- Put each category at the top of its category list. Existing provider categories, custom category ordering, search and poster layouts remain available.
- **Movies:** show the latest 50 films using the provider's film-added date, newest first. Films without a valid added date are not guessed into the list.
- **Series:** make **Recently Added** the default category when Series opens. Customers can still choose another category.
- **Series contents:** include only series first detected as new catalogue entries. A new episode, season, `last_modified` change or metadata update on an existing series must not add it or move it up.
- Do not use premiere/release dates as a substitute for catalogue-added dates.
- Start the Series category empty after the one-time catalogue baseline, then fill it as genuinely new series appear. This avoids presenting thousands of existing series as new or guessing from episode-update dates.
- Show a clear empty message such as “New series will appear here when they are added.”
- Apply the existing adult-content, parental-control and per-account catalogue filters. The apps show only recent IDs that are present in the customer's own downloaded catalogue.
- Keep the existing Sort control available; Recently Added opens newest-first by default.

## Technical approach

1. Add server-side first-seen tracking for provider series IDs.
   - The first successful catalogue read records the current series as the non-recent baseline.
   - Later reads add only previously unseen series IDs with a first-seen timestamp.
   - Existing rows are not changed by `last_modified`, episode counts, seasons or other metadata updates.
   - Use a shared, single-flight cached read rather than a scheduled polling job or writes from every device.
2. Expose the recent series IDs and timestamps through the existing device-token BM Player API.
   - Return no provider credentials, stream addresses or customer data.
   - Apps filter those IDs against their own already-downloaded Series catalogue.
3. Build the Movies category locally from the existing film `added` values.
4. Add the virtual categories to Android/Amazon and the shared Windows/Mac catalogue code.
   - Keep them pinned above provider categories without disturbing saved provider-category ordering.
   - Set the Series opening category to Recently Added while preserving the ability to open another category.
5. Package and release the Android/Amazon, Windows and Mac updates only after the checks pass.

## Verification

- Film tests: newest valid added date first, latest-50 limit, missing dates excluded.
- Series tests: baseline produces no recent series; a newly appearing ID is included; an existing ID with only a later `last_modified` or new episodes is not included or reordered.
- Default-category tests: Series opens on Recently Added; Movies keeps its existing opening behaviour; another category can still be selected.
- Filter tests: adult/parental-hidden and unavailable titles never appear.
- Ordering tests: existing custom provider-category order is preserved.
- Run the Android and desktop test suites, build all three apps, and verify the release downloads.
- Physical-device behaviour remains unverified unless a real device is available.
