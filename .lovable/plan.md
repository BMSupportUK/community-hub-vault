# Put the Pay by bank checkout back as it was

## What changes

- Remove the phone QR code box that now appears on PC and Mac when a customer clicks Pay by bank.
- Pay by bank goes back to the version you tested with the £1 payment: on any device it opens Wise's secure Easy bank transfer page in a new tab, the customer approves in their banking app, and the BM Support page updates to paid on its own.
- Nothing else on the checkout changes: card, crypto, the bank list, the "bank not listed" note and staff bank transfer orders stay exactly as they are.
- Automatic order-numbered Wise links, automatic paid status and the double-payment protection all stay.

## Parked for later

Opening the customer's own banking app without a Wise page is parked until you ask for it again. For when you come back to it, what I found:

- Wise cannot do it; its link always lands on a Wise page first.
- GoCardless can, with BM Support showing the bank list and a QR that leads to the customer's bank. Your GoCardless account refused that part ("Forbidden"), which matches their rule that it needs the paid "Fully custom checkout" add-on.

I will note this on the task list so it is not lost, and build nothing for it now.

## Technical details

- `src/components/checkout/PayByBankSection.tsx`: remove the desktop QR card and the phone/computer split added in commit c11c97098; Wise opens in a new tab for every device, keeping the polling notice.
- `src/lib/wise-pay.ts` and `tests/wise-pay.test.ts`: remove `wisePhoneJourney` / `wisePhoneQrValue` and their tests if nothing else uses them.
- `src/lib/AGENTS.md`: drop the "PC/Mac shows a credential-free Wise QR" clause from the Wise rule.
- `roadmap.md`: add the parked direct banking-app task with the GoCardless add-on finding.
- Memory `features/wise-open-banking-only.md`: record that the Wise QR was rejected and the banking-app handoff is parked by the owner.
- Check: run the Wise tests and open a demo checkout on desktop and phone sizes to confirm no QR shows and Wise opens in a new tab. No real payment is made.
