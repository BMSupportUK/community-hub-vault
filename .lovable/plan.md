# Switch on the File Commander install option without the shop code

The shop code can't be found yet because Amazon hasn't put the app in its shop search. The setting accepts any amazon.co.uk address, so Amazon search pages can stand in for the two listing links until the real pages exist.

## Steps
1. Save the File Commander install setting as switched on, with:
   - BM Support File Manager link: `https://www.amazon.co.uk/s?k=BM+Support+File+Manager&i=mobile-apps`
   - File Commander link: `https://www.amazon.co.uk/s?k=File+Commander&i=mobile-apps`
2. Check that the File Commander option now appears last in the Direct Install sender choices.
3. Once the app shows up in Amazon search (usually within 24–72 hours), swap the first link for the real app page. You can do this yourself in Owner Tools, or send me the page.

## Technical details
- Write the `file_manager_route` app setting `{enabled:true, fileManagerUrl, fileCommanderUrl}`. `isAmazonListingUrl` accepts these addresses, so `fileManagerRouteReady` returns true.
- No code changes.
