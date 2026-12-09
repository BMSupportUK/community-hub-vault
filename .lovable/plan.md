# BM Support branded payment checkout

## Goal
Customers pay by card or by bank on a checkout that reads as BM Support from start to finish. Square (card) and GoCardless (bank) keep handling the money securely behind the scenes; BM Support never holds card or bank details.

## What exists today (checked)
- The secure order page already has one "Choose how to pay" box with two tabs: "Pay by bank" and "Card (Square)".
- Card details are already typed on the BM Support page.
- Pay by bank is set to GoCardless. Pressing the button sends the customer away to a GoCardless page to pick their bank.
- Provider names show to customers ("Card (Square)", Wise wording in the bank text).
- Customers can swap between bank and card, but the swap is not yet locked once card details are submitted or the bank payment is approved. That work was started and left unfinished.

## What customers will see
```text
+--------------------------------------------------+
|  BM Support Secure Payment        Order A6DDCCEC |
|  Total to pay  £xx.xx                            |
|                                                  |
|  [ Pay by bank ]        [ Pay by card ]          |
|                                                  |
|  (bank)  Short steps + "Continue to your bank"   |
|  (card)  Card form on this page + "Pay £xx.xx"   |
|                                                  |
|  Padlock line: "Payments are processed securely  |
|  by regulated UK payment partners."              |
+--------------------------------------------------+
```
1. One BM Support payment panel with the order reference and total at the top.
2. Tabs renamed "Pay by bank" and "Pay by card" – no provider names on the tabs, buttons, progress text or error messages.
3. Card: same on-page form, restyled to match the panel, with plain BM Support wording for declines and "checking your payment".
4. Bank: three short steps (choose your bank, approve in your banking app, come back here), then one "Continue to your bank" button. On return, a BM Support "Payment received" or "We're checking your payment" screen.
5. Both tabs stay switchable until card details are submitted or the bank payment is approved; then both lock with the existing "Your payment is being checked" message.
6. A small footer line names the regulated partners, so the bank statement name is not a surprise.

## Build steps
1. Rename and restyle the payment panel and tabs; remove provider names from all customer-facing payment text. Staff and admin screens keep the real provider names.
2. Finish the swap lock: the card form reports "submitted" to the page, bank approval is read from the order's payment record, and the server refuses a second method once either is in progress. An unapproved bank payment is cancelled when the customer moves to card.
3. Add the BM Support return screen for bank payments (received, still checking, cancelled – with "Try again").
4. Tests for the rules: swap allowed before submission, locked after card submission, locked after bank approval, second method refused by the server.
5. Check on the real secure checkout with a £1 demo order: card tab, bank tab, swap, lock, and return screen. No customer orders touched.

## Limit to know about
The bank-picking page itself still belongs to GoCardless. Earlier in this project, GoCardless refused access to the feature that lets BM Support show its own bank list (their paid "custom checkout" add-on). Step 1 of the build re-checks that; if it is still refused, the customer sees BM Support up to "Continue to your bank", a GoCardless page for choosing the bank, then BM Support again. Nothing else in this plan depends on the add-on.

## Technical details
- Files: `CheckoutTemplate.tsx`, `PayByBankSection.tsx`, `SquareCardPayment.tsx`, `CheckoutCardPayment.tsx`, `pay.$token.tsx`, `pay-choice-lock.ts`, `checkout-pay.functions.ts`, `checkout.functions.ts`, `gocardless.server.ts`.
- `onSubmissionChange` already exists on the card form but nothing consumes it; `paymentOptionsDisabled` is currently fed only by `squareLocked`. Wire a `paymentDetailsSubmitted` state in `pay.$token.tsx` and return a server `paymentChoiceLocked` flag from the unlock read (card attempt key present, or GoCardless billing request fulfilled/payment pending).
- Keep `guardAgainstDoublePayment` and the webhook as the only paths that mark an order paid; tabs are presentation only.
- No schema change expected; payment state comes from existing `order_payments` rows.
- Gotcha 1 in project notes (shared submission state between tabs and forms) is resolved by step 2.

## Optional ideas
- GoCardless custom checkout add-on: BM Support's own bank list and a QR that opens the customer's banking app.
- Receipt email in BM Support branding after payment.
