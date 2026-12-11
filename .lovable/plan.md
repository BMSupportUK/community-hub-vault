# Switch checkout to Square card only

## What changes for customers
- The secure order page has one way to pay online: the Square card form, shown directly on the BM Support page (card number, expiry, security code and the billing-country dropdown). No full-page Stripe screen, no Pay by bank tab.
- The "Choose how to pay" row of tabs goes; the card form is simply shown. The heading reads "Card", with no provider name.
- Placing a Shop order still asks "How do you want to pay?": option 1 becomes "Card", option 2 stays "Crypto (USDT)". Nothing pre-picked.
- A card order keeps the small "Pay with crypto (USDT) instead" link; a crypto order's link reads "Pay by card instead".
- After a successful card payment the order page shows "Payment confirmed" in place, as Square already does.
- The VPN add-on payment page drops its Bank button and takes the card through the same Square form.

## What stays the same
- Crypto checkout, exactly as built.
- Staff-created bank transfer (Wise) orders, which still show the account details on that order only.
- Orders already paid, and any Stripe payment a customer has already started: these are still confirmed and recorded, so nothing in Orders or Profit & costs changes for past sales.
- The order-password rule and the double-payment guard.

## What changes for staff
- Add order, the order payment pop-up and the Orders method picker offer Square first and no longer list Stripe.
- Unpaid orders that were created as Stripe pay through Square when the customer opens them.
- The Pay by bank provider box in the dashboard is hidden while checkout is card only (the saved setting is left alone so it can be brought back).

## Build order
1. Flip the single gateway rule so every online card order resolves to Square, and turn the Stripe checkout flag off.
2. Remove the Stripe-only refusal on the Square charge so ordinary orders can be charged; keep the amount computed on the server from the order.
3. Secure order page: remove the Pay by bank tab and tab row, show the Square form, relabel, update the switch links.
4. Shop order pop-up: rename option 1 to "Card".
5. VPN payment page: replace Bank/Card buttons with the Square form (first confirm its server side can charge through Square; add that path if not).
6. Staff pickers and the provider box as above.
7. Update tests and rules, then check with Square's test card on a dummy order at desktop and phone sizes.

## Technical details
- `src/lib/payment-methods.ts`: `STRIPE_CHECKOUT_ENABLED = false`; `checkoutCardGateway` returns `square` for every order. Update `tests/payment-methods.test.ts` to expect Square for new, existing and manual orders.
- `src/lib/checkout-pay.functions.ts` (~line 117): drop the "not a Square order" refusal in the Square charge; keep `square_attempt_key` idempotency. `checkoutStripeSession` refuses new sessions while the flag is off; the Stripe sync/reconcile paths stay for in-flight payments.
- `src/lib/checkout.functions.ts`: `canPayByBank` false for online orders; `cardGateway` from the shared helper.
- `src/components/checkout/CheckoutTemplate.tsx`, `CheckoutCardPayment.tsx`, `src/routes/pay.$token.tsx`: remove the `PayByBankSection` mount and tab list for online orders; `StripeCardPay`/`StripeCheckoutPage` left unmounted, not deleted.
- `src/lib/crypto-checkout.ts`: `ORDER_PAY_OPTIONS` option 1 label "Card", hint updated; value mapped to Square on order creation in `shop.tsx`.
- `src/routes/vpn-pay.$token.tsx`: Square form only.
- `admin-add-order.tsx`, `OrderPaymentDialog.tsx`, `OrderStatusAdminCard.tsx`, staff tabs in `shop.tsx`: already keyed on `STRIPE_CHECKOUT_ENABLED`, so the Stripe entries drop out; default to Square.
- `pay-choice-lock.ts` and `checkout-payment-state.server.ts`: lock still driven by a real card submission; update `tests/pay-choice-lock.test.ts`.
- Rules: replace the gateway line in `src/lib/AGENTS.md`; memories for the gateway and Pay by bank are already updated.
- Related known gaps (not part of this work unless asked): Check payment and the scheduled payment check still use separate settlement routines.

## Not verified yet
- Square's payout speed on your account; this plan only changes which provider takes the card.
- A real card on a real order; the check will use Square's test card on a dummy order, and the changes go live only once published.
