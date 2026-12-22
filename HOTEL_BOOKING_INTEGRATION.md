# Hotel booking integration — Fly Home Safari

## Current website implementation

The Hotels tab accepts destination, check-in, check-out, guest count and room count. It validates the search inputs and opens a full-page results view containing:
- A Stay22 accommodation list iframe with destination and travel details.
- A separate, expandable Stay22 map iframe.
- Booking.com and Expedia search links as additional options.
- A visible disclosure explaining that suppliers confirm prices, taxes, availability and booking conditions, and that Fly Home Safari may earn commission on eligible tracked bookings.

The public page loads the Stay22 Allez script with the configured `imaID`. The list and map iframe URLs currently use the AID value `flyhomesafari` and separate campaign labels. The AID must be confirmed against the actual Stay22 Hub account before affiliate attribution is described as verified. The script's `imaID` and the iframe's `aid` are different identifiers; do not substitute one for the other.

## Flight partner implementation

The homepage loads the Travelpayouts flight widget using widget ID `26125` and includes the Aviasales fallback partner link. The page discloses that eligible flight bookings may earn commission and that the airline or travel partner handles checkout and ticket confirmation.

The existence of a widget or affiliate URL does not prove that a booking was completed, attributed, or paid. Confirm click and booking attribution in the relevant partner dashboards.

## Stay22 verification checklist

1. Sign in to the Fly Home Safari Stay22 Hub.
2. Confirm the permanent AID shown in the account matches `flyhomesafari`.
3. Confirm the Allez script `imaID` is the one issued for this account.
4. Open a test destination search on desktop and mobile.
5. Confirm the list and map load, and that a property click opens the expected booking provider.
6. Check Stay22 reporting for the test click and campaign attribution.
7. Do not treat a click as a booking or commission. Reconcile reported bookings and payouts in the partner dashboard.
8. If the AID or `imaID` differs, update only after confirming the correct account-issued values.

## Travelpayouts verification checklist

1. Confirm the Travelpayouts account has the Aviasales programme approved and active.
2. Confirm widget ID `26125` and fallback link are associated with the Fly Home Safari account.
3. Test the widget and fallback on desktop and mobile.
4. Check Travelpayouts click and booking statistics after allowing for the provider's reporting delay.
5. Do not infer a commission from a click or an estimated booking status.

## Other hotel partner options

- Agoda affiliate programme: applications and programme access are subject to partner review.
- Booking.com Demand API: requires the appropriate partner status, Partner Centre access, API credentials and affiliate ID.
- Expedia Rapid API: requires partner approval and launch-readiness checks.

Do not add additional partner APIs, credentials, or redirects until the account is approved and the integration has been tested.

## Launch safeguards

- Do not describe direct Booking.com or Expedia fallback links as independently commission-tracked unless verified.
- Do not display sample, estimated or invented room prices or availability.
- Keep supplier credentials out of GitHub and browser JavaScript.
- Keep supplier booking, payment, cancellation and ticket confirmation on the provider's own checkout.
- Keep the existing working flight and hotel search interfaces intact while verifying affiliate attribution.
- Never claim that all clicks or bookings are tracked or commissionable.

## Official Stay22 documentation

- [Developer overview](https://dev.stay22.com/docs)
- [Maps overview and iframe setup](https://dev.stay22.com/docs/maps)
- [Allez overview and supported providers](https://dev.stay22.com/docs/allez)
- [Quickstart](https://dev.stay22.com/docs/quickstart)
- [Stay22 FAQ](https://www.stay22.com/faqs)
- [How to create a map in the Hub](https://community.stay22.com/how-to-create-a-map)
