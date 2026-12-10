# Correct checkout payment warnings and locking

## Confirmed issue
Checkout treats a manual customer's card-only restriction as though they have submitted a payment. That produces a false “payment is being checked” warning before payment. Conversely, the card form's submission callback is unused, so ordinary customers can leave it while a charge is being confirmed. Existing server safeguards reject some duplicate attempts, but do not correct the misleading page state.

## Proposed repair
- Separate which payment methods an order permits from whether a payment has been submitted. Manual card customers keep their existing card-only restriction, with no checking warning until a real submission.
- Give the payment tabs and forms one shared payment status. Card submission locks other choices; invalid details before submission do not lock them. Definitive rejection releases the lock; an uncertain result retains it and keeps **Check payment status** visible.
- Restore unresolved payment status when checkout is reopened, using existing saved attempts and provider-verified bank approval. Merely browsing a bank page must not be presented as approval.
- Apply the same lock to alternative payment switches, preserving server-side duplicate-payment checks independently of the page.
- Keep Stripe selected for Pay by bank while GoCardless is under review. Do not redesign checkout, change permitted manual-order methods, or alter existing customer orders.

## Verification
Add focused tests for manual card-only orders before submission, ordinary orders before submission, card submission, definitive rejection, uncertain confirmation, bank approval and reopening an unresolved attempt. Check the password-protected checkout with controlled payment responses, without charging customers or creating live payment links.

## Technical details
- Keep `squareLocked` (or rename it explicitly) as a method-availability restriction only; it must never drive the submission warning.
- Wire `SquareCardPayment` → `CheckoutCardPayment` → `pay.$token` submission reporting and pass shared status into `CheckoutTemplate`.
- Extend the existing token/password-protected checkout read to return unresolved payment state from saved card attempts and verified bank state; fail closed on uncertain payment reads.
- Preserve existing payment guards, settlement checks and webhook behaviour. Cancelling unapproved bank attempts before changing methods must use provider-supported cancellation and cannot release a lock if approval is uncertain.
- No schema changes expected. Review server-runtime and server-function rules before implementation.

## Scope and approval
This is a coordinated payment-state repair across the page, forms and protected payment reads, not a one-line text fix. No checkout code or payment data has been changed in this review; approval is needed before implementation.
