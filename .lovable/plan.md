# Wise Open Banking for sales

## Requested result
Use the Wise Business account to collect customer sales through **Pay by bank → Easy bank transfer**. Do not offer domestic or international manual bank transfers. You have confirmed those methods are now turned off when creating your Wise link.

## 1. Verify the customer payment route
- Inspect a Wise payment link created with only Easy bank transfer enabled, including the choices a signed-out customer actually sees.
- Confirm GBP amount, order reference, expiry and payment confirmation information can be tied reliably to one sale.
- Check Wise's supported access for creating and tracking payment links automatically. The existing website Wise client reads account information; it does not create payment links. Wise's published standard personal-token documentation does not establish payment-link creation support.
- **Decision gate:** if automatic link creation is unavailable, explain the restriction and obtain your agreement before adding any manually created, per-order link workflow. Do not substitute a reusable payment link or expose bank details.

## 2. Integrate only the verified route
- Once supported access is confirmed, add Wise as a selectable Pay by bank provider for admin/management.
- Create one order-bound payment request for the correct outstanding GBP amount. Keep the existing order-password requirement and payment-method locks.
- Open the verified Wise-hosted Easy bank transfer page from the customer's Pay by bank button.
- Only confirm payment from trusted receipt information matched to the correct order and amount—not from returning to the website or clicking a confirmation button.
- Preserve Square card payments, existing staff-only manual transfer workflows, historical payments and subscription dates. Keep already-started payments with their original provider.
- Include Wise payment records and actual provider fees in the existing sales/profit reporting without counting the sale twice.

## 3. Test before switching
- Run a real £1 order-linked test, with your approval for the payment, through the customer payment page and Wise bank approval.
- Verify the money reaches Wise, the correct order reads back as paid, and notices/accounting occur only once.
- Test wrong amounts, missing references, abandoned payments, duplicate receipts and expired links; none should incorrectly mark an order paid.
- Check that domestic/international transfer choices are absent on the tested Wise page.
- Switch new customer Pay by bank sales to Wise only after the complete test succeeds. Leave the currently configured provider unchanged until then.

## Technical safeguards
- Use server-side credentials and verified order access; no Wise secrets or account details in browser code.
- Review the existing Wise email matching and receipt trust before reusing it for Open Banking confirmations; the code currently matches exact GBP amounts and unambiguous order references, but that alone does not verify a new payment-link flow.
- Add focused payment, access, duplicate-confirmation and accounting regression tests alongside the existing tests.
- Do not modify locked ticket-channel or video-call code.

## References
- [Wise Easy bank transfer](https://wise.com/help/articles/3pM3Nhk338JH0EJ9otgtJZ/how-to-receive-money-by-easy-bank-transfer-for-businesses)
- [Wise payment links and selectable methods](https://wise.com/help/articles/4qr3kkvIQlHNiD8BegEB4u/getting-paid-to-your-wise-business-by-payment-link)
- [Wise standard API token limitations](https://docs.wise.com/guides/developer/auth-and-security/personal-api-token)