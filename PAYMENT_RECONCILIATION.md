# Payment and Commission Reconciliation

## Purpose

Keep customer booking values, partner commission estimates, partner-confirmed commission, adjustments, and cash payouts as separate financial facts. Never present a partner booking status as proof that money has reached Fly Home Safari.

## Reporting definitions

- **Booking gross value:** the customer's booking value, recorded in the booking's original currency. It is not Fly Home Safari revenue.
- **Estimated commission:** a partner-reported commission for an action in the `processing` state. It is potential income, not confirmed earnings.
- **Confirmed commission:** commission on an action in the partner's `paid` state. This is partner-confirmed earnings, not necessarily cash received by the owner.
- **Cancelled action:** excluded from current eligible commission; retain the record for audit and reconciliation.
- **Adjustment:** a signed positive or negative correction. Keep it visible rather than silently overwriting prior records.
- **Payout received:** a payment record from the partner's payments endpoint. Only this belongs in the actual-payout total.
- **Payout allocation:** links actions included in a particular payment, where the partner provides that detail.

## Travelpayouts mapping

Use the official Finance API for balance/action and payout data:
- `GET /finance/v2/get_user_actions_affecting_balance` — action state, booking value, commission, action ID and dates.
- `GET /finance/v2/get_user_payments` — actual payment history.
- `GET /finance/v2/get_user_actions_affecting_payment?payment_uuid=...` — action allocations for a payment.
- `GET /finance/v2/get_user_balance` and `GET /finance/v2/get_user_next_payout` — partner balance and expected next payout snapshots.

Map `processing` to estimated commission, `paid` to partner-confirmed commission, and `cancelled` to cancelled actions. A `paid` action is not the same thing as a completed cash payout. Use the payments endpoint for payout totals.

Travelpayouts documents the finance API's currency options as USD, EUR and RUB. Do not convert these to TZS or GBP without an explicit exchange-rate source and conversion timestamp. The ledger also allows the website's manually recorded TZS/GBP records, but keep currencies separate.

## Data model

- `bookings`: manually entered supplier-confirmed customer bookings.
- `affiliate_actions`: partner action records, unique by source and action ID.
- `affiliate_payouts`: actual partner payment records, unique by source and payment UUID.
- `affiliate_payout_actions`: action-to-payment allocation records.
- `commission_adjustments`: signed correction/reversal records with a reason.

Partner-imported records must not be copied into `bookings` as if they were separate customer bookings. This avoids double counting.

## Reconciliation rules

1. Aggregate each currency separately. Never add USD, EUR, RUB, TZS or GBP together.
2. Display booking gross value, processing commission, confirmed commission, adjustments, partner balance, expected payout, and actual payouts as separate measures.
3. Do not infer a payout from a commission action state.
4. Preserve cancelled actions and negative adjustments for audit history.
5. Upsert partner actions by `(source, action_id)` and payments by `(source, payment_uuid)`; imports must be safe to repeat.
6. Match payout allocations by source, payment UUID and action ID. Do not add allocation amounts on top of payment totals.
7. Show the source and last successful import time beside imported figures.
8. Keep the Travelpayouts API token in a Cloudflare Worker secret only. Never place it in browser JavaScript, public HTML, GitHub, or chat.
9. Do not claim the ledger is live until D1 is migrated, the Worker import is implemented and deployed, and records are reconciled against the partner Finance dashboard.

## Current implementation status

The D1 schema now defines the separate tables above. The existing owner Worker and dashboard still expose only the original manual booking report. The new tables are not yet read or written by the API, and no Travelpayouts token has been configured. Therefore this is a database foundation, not an active commission/payout dashboard. Apply the updated schema to the Cloudflare D1 database before deploying code that uses these tables.

## Official references

- [Travelpayouts API of affiliates balance and payment](https://support.travelpayouts.com/hc/en-us/articles/5169505760402-API-of-affiliates-balance-and-payment)
- [Travelpayouts API of affiliate programs booking statistics](https://support.travelpayouts.com/hc/en-us/articles/360019864079-API-of-affiliate-programs-booking-statistics)
- [Why can my account balance change?](https://support.travelpayouts.com/hc/en-us/articles/206635047-Why-can-my-account-balance-change)
