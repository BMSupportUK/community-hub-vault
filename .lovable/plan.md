# Return customers to BM Support after Wise payment

## Customer experience
- On a phone, **Pay by bank** takes the customer through Wise and their banking app, then returns them to the same BM Support order where Wise and the bank support automatic return.
- On a PC or Mac, **Pay by bank** also shows a QR code. The customer scans it with their phone camera, continues through Wise on the phone and approves in their banking app; the computer checkout updates when payment is verified.
- The returning order refreshes itself and shows payment only after BM Support has verified the completed payment with Wise.
- If a bank or Wise does not return automatically, the customer gets a clear manual-return instruction; the existing checkout continues checking for payment.

## Implementation
1. Test whether the Wise payment-request API used by the site accepts a merchant return address, using a disposable £1 draft and cancelling it afterwards. Do not assume support from Wise's unrelated embedded-flow APIs.
2. Pass an order-specific BM Support return address from `PayByBankSection` through `checkoutWiseBank` into `getOrCreateWiseLink`. Reuse the existing `isOwnReturnUrl` allowlist so Wise can only return to BM Support-controlled HTTPS pages.
3. Use the same browser tab for the Wise phone journey. Preserve the already-entered order password only in that tab's `sessionStorage`, restoring it solely for a marked Wise return; never put the password in the Wise URL or weaken the normal fresh-entry requirement.
4. On PC and Mac, display the same order-specific Wise URL as a QR code using the project's existing `react-qr-code` support. The QR contains only the Wise payment URL, never the BM Support order password. Keep the computer checkout polling so it updates after phone approval.
5. On return, reload the checkout immediately. Keep the current server-side checks: the order's own Wise request must be completed for the exact GBP total and matching order reference. A return URL or query parameter must never mark an order paid.
6. If Wise rejects or ignores return addresses, retain the safe manual-return fallback and report that automatic return cannot be guaranteed rather than pretending it works.

## Checks
- Add focused tests for return-address validation, Easy-bank-transfer-only payment methods, and server-verified paid status.
- Test ordinary checkout opening, Wise return, cancelled/incomplete return, and the no-password-in-URL rule.
- Verify that the PC/Mac QR encodes the exact Wise payment URL and contains no BM Support credentials.
- Run the relevant test suite and check the production build.
- Verify the phone-sized journey and computer QR handoff in the browser; confirm real banking-app behaviour with a disposable £1 payment only if needed, then cancel the test order without altering genuine sales.
