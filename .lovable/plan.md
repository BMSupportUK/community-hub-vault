# Mark order #b54242bb (existing customer) as completed, backdated to November

## Goal
Mark order #b54242bb · existing as a completed sale, dated the same November day the account was extended. Nothing else on that customer's account changes: no expiry date, renewal date, subscription line or credential date moves, and the order stays marked as still awaiting payment.

## Steps
1. Look up the order by its reference and read its current status, its paid date (which should be empty), its items and the customer it belongs to.
2. Find the November date the account was extended. That's the "Subscription extended" record for this order or customer, taken from the subscription history or credential expiry change. Show you the date before saving anything.
3. Change only this order: set the status to completed and set the completed date (and who completed it) to that November date. Leave the paid date empty so it still shows as awaiting payment.
4. Do it as a direct data change, not through the normal "Complete" button. That button also extends the subscription, updates the expiry and sends the completion message, and you don't want any of that.
5. Check it worked: the order shows Completed under the November date in Orders and Profit, it still shows in the awaiting-payment list, and the customer's expiry, renewal and subscription dates match what they were before.

## Technical details
- One update to `orders` for that row: `status='completed'`, `completed_at=<extension timestamp>`, `completed_by=<original extender if recorded>`. `paid_at`/`paid_by` stay null.
- Before the update, snapshot `customer_subscription_history`, `customer_account_renewal_dates` and the credential expiry, then compare them after.
- Check for triggers on `orders` that react when the status changes to completed (subscription, credential expiry, referral credit, automated messages). If one would fire, run the update with that side effect disabled for this one change, or mark the order as already renewed so it doesn't extend again.
- No code changes.

## Open point
From here I couldn't read the order itself because of database access limits. I'll confirm the exact November date in step 2 before saving.
