# Manual order dates for expired subscriptions

## Requested change
When adding a manual order for an expired subscription, automatically use the day the order is created—not its old expiry date.

## What I confirmed
The Add order page currently copies the subscription expiry into Order date without checking whether it has passed. This happens both when selecting a customer with one account and when selecting an individual account. The save action sends the selected date as the order creation date.

## Changes
1. Apply one shared date rule to both customer and account selection:
   - Already expired: default to today's UK date.
   - Still active: retain the current expiry-date default.
   - Missing or invalid expiry: default to today rather than retaining a previous customer's date.
2. Recheck an automatically selected creation-date default when saving, so an order left open overnight uses the day it is actually created.
3. Update the explanation beneath Order date to describe the expired-subscription rule. Keep the existing calendar available for deliberate date overrides.
4. Leave existing orders, subscription expiry dates, renewal calculations, completion dates, payments and payment dates untouched. Do not backfill old orders.

## Technical details
Use a small shared date helper with an explicit current time and UK date handling. Integrate it into both selection handlers in the Add order page, and distinguish automatic defaults from deliberate calendar selections. Keep the existing authorised order creation flow.

## Checks
- Expired subscription defaults to creation day.
- Active subscription retains its expiry-date default.
- Expiry at the current time uses creation day.
- Missing/invalid expiry resets to creation day.
- Switching between accounts recalculates the date.
- An overnight draft uses the creation day when saved, unless deliberately overridden.
- Check UK midnight and daylight-saving boundaries.
- Run the relevant tests and check the updated page in preview where sign-in access allows.
