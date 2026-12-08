# Pay by bank that opens the customer's own banking app

## What I checked

- Wise cannot do this. Its payment link always lands on a Wise page first, and its system dropped every return address I sent it.
- GoCardless can. It lets BM Support show the bank list itself, then gives a link (and a QR code) that goes to the customer's bank, not to a payment page.
- Your GoCardless account is connected and already returns 59 UK banks. The direct-to-bank part answered "Forbidden" on your live account, which matches GoCardless's rule that it needs their paid "Fully custom checkout" add-on.
- Customer Pay by bank is currently set to Wise, and the GoCardless option is switched off in the checkout.

One honest limit: a PC or Mac has no banking app, so the handoff from a computer is always a QR code scanned with the phone. The difference is where the QR leads: the customer's bank, never Wise.

## What you need to do first

Add the "Fully custom checkout" add-on to your GoCardless account (GoCardless dashboard, plan and add-ons; their pricing page lists the cost). Nothing below can take a real payment without it. Until it is on, customers stay on the current Wise checkout, unchanged.

## How it will work for the customer

On a PC or Mac:

```text
Pay by bank -> pick their bank on the BM Support page -> QR code appears
-> scan with phone camera -> their banking app opens with the payment ready
-> approve -> the PC page turns to "Paid" on its own
```

On a phone:

```text
Pay by bank -> pick their bank -> their banking app opens
-> approve -> sent back to BM Support automatically
```

- The bank list sits inside the BM Support checkout with a search box; unavailable banks are not shown.
- The amount, who is being paid and the order number are shown before the customer continues, as the payment rules require.
- A bank link lasts a short time. If it runs out, the page offers a fresh QR instead of failing.
- "Bank not listed? Pay by card" stays as it is.
- Staff-created bank transfer orders, card and crypto are not touched.

## Build steps

1. Check the add-on is live with a read-only call; if it still says Forbidden, stop and tell you, leaving Wise in place.
2. Add the bank picker and the bank QR / open-bank button to the checkout, used only when the provider is GoCardless.
3. Create one payment per order, tied to the order number, and cancel any open Wise or earlier bank request before starting a new one so an order can never be paid twice.
4. Mark an order paid only when GoCardless confirms that exact payment for the exact amount (existing confirmation path plus the page's own checking). The return to BM Support never counts as proof.
5. Send you a £1 demo order. Only after that real payment shows as paid do customers move from Wise to this flow, as with the earlier GoCardless and Wise tests.
6. Keep an automatic fallback: if GoCardless refuses a request, the customer gets the current checkout instead of an error.

## Technical details

- GoCardless Billing Request per order (payment_request, GBP, faster_payments, order id in metadata) -> `collect_customer_details` -> `select_institution` -> create Bank Authorisation with `redirect_uri` back to the checkout. Use its `url` for the phone button and encode the same `url` in the desktop QR (rendered locally with the existing QR component so no checkout password is ever inside it).
- New server functions beside `checkoutGoCardlessBank` in `src/lib/checkout-pay.functions.ts`: list institutions (cached, enabled only), start direct bank payment, refresh expired authorisation. All validate the checkout token and password like the existing ones.
- `src/lib/gocardless.server.ts`: institution list, action calls, bank authorisation create/read, billing request cancel; a 403 on the restricted calls maps to "direct handoff unavailable" and falls back.
- `src/components/checkout/PayByBankSection.tsx`: replace the hard-coded `GOCARDLESS_ENABLED = false` with the server-resolved provider; phone/desktop split reuses `wisePhoneJourney`.
- Existing webhook `src/routes/api/public/hooks/gocardless.ts` and `syncGoCardlessOrder` stay the source of truth for paid status; order_payments provider stays `gocardless`, so Profit reporting is unchanged.
- Tests in `tests/`: QR value accepts only the bank authorisation address and carries no credentials; one open request per order; paid only on confirmed status with matching amount; fallback on refusal.
- Update the Wise note in `src/lib/AGENTS.md` and the Pay by bank memory once the £1 test passes.

## Not verified yet

- Whether the link passes through a GoCardless address for a moment before the bank opens. I will check this on the £1 test and tell you exactly what the customer sees.
- Which banks open the app straight from a camera scan and which open the bank's website first; this depends on each bank.
