# Move Andrew Curbeson's renewal sale to the date it was completed

Andrew Curbeson's renewal order is dated 3 January 2027, so it shows under 2027 in the admin Orders list. He actually renewed in 2026. The 2027 date is when his line runs to, not when the sale was made.

## What changes
- The order's sale date is set to the date the sale was completed in 2026, so it shows under 2026 in Orders and in Profit & costs.
- His line's expiry is not touched, so it still shows as active into 2027.
- No other order changes, and nothing changes on the provider panel.

## Steps
1. Look up the order and find when it was marked complete. Use the time it was paid or set up, whichever finished the sale.
2. Set the order's sale date to that completion date.
3. Check it now shows under the right month in 2026 on the Complete tab, and that his expiry still reads 2027.
4. If the order has no completion time recorded, stop and ask for the date instead of guessing.

## Technical details
- This is a one-off data fix for one order, done by updating its row in Lovable Cloud. No code or schema changes.
- Leave the line's expiry date as it is.
