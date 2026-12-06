# Gift vouchers customers buy and spend

## What customers get
- A new "Gift vouchers" section in the Shop where a customer buys a voucher for a set amount (for example £10, £25, £50, or a custom amount).
- They pay with the normal checkout options (Pay by bank or Square card).
- Once the payment is confirmed, the voucher gets a unique code (for example BM-7KQ4-XP2M). It shows on the buyer's "My vouchers" page, ready to copy or send to someone as a gift.
- At shop checkout, anyone signed in can enter a voucher code. The voucher balance comes off the order total, and they pay any amount left with a normal payment method.
- If the voucher covers the whole order, the order is marked paid straight away with no other payment.
- Any unused balance stays on the voucher for the next order. "My vouchers" shows the remaining balance and where it was spent.
- If an order paid by voucher is cancelled, the amount goes back onto the voucher.

## What admins get
- A Vouchers tab in the admin Shop management: every voucher with its code, buyer, balance, status and spending history.
- Admin can issue a free voucher (as a goodwill gesture), turn a voucher off, or adjust its balance with a reason.
- Profit & costs counts voucher money once, when the voucher is bought. Spending a voucher later is not counted as new income, so sales are never counted twice.

## Rules
- Vouchers never expire. This can be changed if you want an expiry date.
- Codes are random and can't be guessed. Repeated wrong guesses are rate-limited.
- A voucher can be used together with referral credit and discount codes. Discounts come off first, then the voucher.
- A voucher can't be swapped for cash or used to buy another voucher.

## Technical details
- New tables: `gift_vouchers` (code hash plus last 4 shown, initial and balance in pence, buyer, issued_by, status, source purchase/admin) and `gift_voucher_ledger` (voucher, order, change in pence, reason, actor). Both have RLS: owners see their own vouchers, and admin/management see all of them. All changes go through SECURITY DEFINER RPCs only.
- RPCs: `redeem_gift_voucher(order_id, code)` locks the voucher row, applies min(balance, order remaining) and writes a ledger row. `restore_gift_voucher_for_order` runs from the cancellation path. `admin_issue_gift_voucher` and `admin_adjust_gift_voucher`.
- Voucher purchase is a shop product type "gift_voucher". Payment confirmation (the shared order-paid path used by GoCardless, Square and Stripe) creates the voucher, so it is never created before payment.
- Checkout total = items − discount − referral credit − voucher. A £0 remaining total completes payment through the existing paid-order function.
- Tests: partial use leaves the correct balance, a full-cover order is marked paid, cancelling restores the balance, a voucher is not created before payment, and voucher spending is excluded from profit.
- Save the voucher rules to project memory.
