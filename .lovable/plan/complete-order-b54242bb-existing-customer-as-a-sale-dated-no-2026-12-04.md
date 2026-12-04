# Complete order #b54242bb (existing customer) as a sale, dated November

## Goal
The order is already marked as paid. Mark it as a completed sale, dated the same November day the account was extended. Nothing else on the account changes: no expiry, renewal, subscription, credential, payment or line dates.

## Steps
1. Look up the order by its reference. Check that it's paid and find the November date the account was extended.
2. Change only this order: set it to completed, with the completed date set to that November extension date.
3. Skip the normal "Complete" button. It would extend the subscription again, change the expiry and send messages.
4. Check it worked: the order shows as a completed sale under November. The paid date, expiry, renewal and subscription dates are the same as before.

## Technical details
- One update to `orders`: `status='completed'`, `completed_at=<November extension timestamp>`. Nothing else on the row changes, `paid_at` included.
- Snapshot `customer_subscription_history`, `customer_account_renewal_dates` and the credential expiry before the update and after it, then compare.
- If a trigger on `orders` would react when the status changes to completed, stop that side effect for this one update.
- No code changes.
