# Hotel booking integration — Fly Home Safari

## Current website behaviour

The Hotels tab now accepts a destination, check-in date, check-out date and guest count. It validates the dates and builds destination/date-specific searches for Booking.com and Expedia. The traveller completes the booking and payment on the selected provider's website.

Important: these direct search links are a functional booking handoff, not an affiliate integration. They do not currently attribute commissions to Fly Home Safari, and Fly Home Safari does not display or guarantee provider prices or availability.

## Recommended commission integration: Stay22

Stay22 is the recommended next partner to connect because its published standard sign-up has no application or approval process and its Maps product can be embedded as an iframe without building a hotel API backend.

1. Create a free Stay22 Hub account at https://www.stay22.com/ .
2. Choose an account affiliate ID (AID) representing Fly Home Safari.
3. In the Hub, create a Map for a destination page, or use the Allez generator to create a tracked accommodation link.
4. Copy the official embed code or generated tracked link from the Hub.
5. Add the AID / embed code to this site. Never put a supplier API secret in public HTML.
6. Test the map and a tracked outbound booking click, then confirm the click appears in Stay22 Hub reporting.

Developer documentation:
- https://dev.stay22.com/docs/maps
- https://dev.stay22.com/docs/quickstart
- https://www.stay22.com/faqs

Example map embed from Stay22's developer documentation (replace the example AID and destination with values created in the Fly Home Safari account):

```html
<iframe
  src="https://www.stay22.com/embed/gm?aid=YOUR_STAY22_AID&address=Zanzibar"
  title="Places to stay near Zanzibar"
  style="width:100%;height:420px;border:0;border-radius:16px"
  loading="lazy"
  referrerpolicy="strict-origin-when-cross-origin"
></iframe>
```

## Other partner paths

- Agoda's affiliate programme offers links and hotel tools, but its official FAQ says applications are reviewed.
- Booking.com Demand API requires Managed Affiliate Partner status, Partner Centre access, an API token and affiliate ID.
- Expedia Rapid API requires partner status and launch-readiness checks.

## Launch safeguards

- Do not describe direct Booking.com / Expedia search links as commission-tracked.
- Do not display sample, estimated or invented room prices or availability.
- Keep supplier credentials out of GitHub and browser JavaScript.
- Show provider cancellation, payment and booking conditions before the traveller completes a reservation.
