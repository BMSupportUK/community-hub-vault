# Link manual customers to their new website account

## What the customer sees
1. A customer signs up with an email that's already on a manual customer record.
2. They confirm the email as usual (the code or link sent to that address). This proves the address is theirs, so nobody can take over a manual customer's details just by typing their email.
3. Straight after confirming, they're signed in and see "Welcome back — we've found your existing account" with a box to set their password.
4. Once the password is saved, everything from the manual record appears in their account: subscription and expiry, orders, app logins, devices, account number and history.
5. Staff see the customer as one site account. The manual record is marked "Merged into <username>" and is no longer listed separately.

## Rules
- Only the exact email (ignoring capitals and spaces) counts as a match.
- Matching starts only after the email is confirmed.
- If two manual records share the email, staff merge them by hand; nothing merges automatically.
- If the site account already has a subscription, the later expiry is kept and nothing is lost.
- Staff/admin accounts are never merged.

## Technical details
- Step 1: list every table and function linked to `manual_name_customers.id` (for example `player_offsite_customers.manual_customer_id`, the functions `admin_customer_subscriptions`, `admin_customer_subscription_list`, `admin_manual_customer_emails`, `admin_manual_customer_checkout_email`, `admin_set_manual_customer_name`), plus manual orders and credentials, then write the move for each one.
- Migration: add `merged_into uuid` and `merged_at` to `manual_name_customers`; add a `merge_manual_customer_into(p_user uuid)` SECURITY DEFINER function. It runs only for the caller's own confirmed email, locks the row, moves all linked rows in one transaction and keeps the later expiry.
- A trigger on email confirmation (or a call on first sign-in after confirmation) sets a `password_setup_required` flag in the existing `password_change_required` table and runs the merge.
- Frontend: the existing required-password screen shows the "existing account found" text and uses `supabase.auth.updateUser({ password })`.
- The manual customer lists and admin functions skip merged rows.
- Tests: email match, no merge before confirmation, later expiry wins, and duplicate records are not merged.
