# Pay with a PayPoint voucher (paysafecard)

## How it works for customers
- At secure checkout, a new payment option sits beside Pay by bank and Card: "Pay with cash voucher (paysafecard)".
- The customer buys a paysafecard voucher for cash at any PayPoint shop. They get a printed 16-digit PIN.
- At checkout they choose that option and go to paysafecard's own secure page, where they enter the PIN. More than one voucher can be combined to cover the price.
- When paysafecard confirms the payment, the order is marked paid automatically, just like Pay by bank, and staff get the usual paid notification.
- If they cancel or the vouchers don't cover the price, the order stays unpaid and nothing is taken.

## How it works for you
- You need a paysafecard merchant account from Paysafe. They review your business before they approve it. Once approved, they give you an API key.
- Admin can turn the option on or off in the payment settings. It only shows to customers once the key is saved and a £1 test payment has gone through.
- Profit & costs shows paysafecard as its own payment method, with its fee taken off net profit.

## Waiting on you
- Paysafe merchant approval and the API key. Nothing goes live until both exist.

## Technical details
- Paysafecard REST API: create a payment (amount, GBP, success/failure URLs, notification URL, customer id = profile id) and redirect to auth_url. On the webhook or return, retrieve the payment, then capture it when status is AUTHORIZED, then mark the order paid through the shared order-paid path.
- Public route `/api/public/paysafecard-notify`: never trusts the body; it re-fetches the payment by id with the API key and checks amount, currency and order before capturing. Capture is idempotent.
- Secret `PAYSAFECARD_API_KEY` (plus test/live mode in app_settings). The option is hidden when the secret is missing, matching how GoCardless is handled.
- `order_payments` row with method "paysafecard" and fee.
- Tests: an amount mismatch is rejected, a repeated notification doesn't double-pay, and the option is hidden without the key.
- Save to memory: customers can pay with PayPoint-bought paysafecard vouchers.
