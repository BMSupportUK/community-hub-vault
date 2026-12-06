# Switch Pay by bank to GoCardless (after a £1 test)

## Where things stand
- GoCardless live key and webhook secret are already saved, so the admin "Pay by bank provider" card shows GoCardless as ready (live mode).
- No provider has been chosen yet, so customers still pay by bank through the current provider (Stripe).
- Your rule: customers only move to GoCardless after a real £1 demo payment goes through.

## Steps
1. Check the GoCardless connection works: a harmless read of your GoCardless account, plus confirm the webhook address in GoCardless is `https://bmsupport.uk/api/public/hooks/gocardless` (or your published address).
2. Make a £1 demo order on the demo account, set to pay through GoCardless only for that order. Customers stay on the current provider.
3. You pay the £1 from your bank. I check that GoCardless reports it paid, the order turns paid by itself, and the fee shows under Profit & costs, with no figures added to the totals.
4. Only if step 3 passes: switch the Pay by bank provider to GoCardless in the admin card. If it fails, nothing changes for customers and I report why.

## Technical details
- Provider comes from `app_settings` key `PAY_BY_BANK_PROVIDER_KEY` through `resolvePayByBankProvider`; currently no row.
- Payment confirmation goes through `src/routes/api/public/hooks/gocardless.ts` (signature checked with `GOCARDLESS_WEBHOOK_SECRET`) and the payment-check/reconcile paths.
- No database structure changes.
