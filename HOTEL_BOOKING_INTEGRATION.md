# Hotel booking integration — Fly Home Safari

## Current website behaviour

The Hotels tab now accepts a destination, check-in date, check-out date and guest count. It validates the dates and builds destination/date-specific searches for Booking.com and Expedia. The traveller completes the booking and payment on the selected provider's website.

Important: the site now loads the Fly Home Safari Stay22 Allez script globally, which may optimize eligible Booking.com and Expedia links and apply referral tracking where supported. The hotel search still hands travellers off to the providers, and the live attribution path has not yet been verified in Stay22 reporting. Do not claim that every click or booking is tracked or commissionable. Fly Home Safari does not display or guarantee provider prices or availability.

## Recommended commission integration: Stay22

Stay22's current developer documentation offers two low-lift options that fit this static GitHub Pages website:

- **Allez:** a tracked accommodation link that routes a visitor to a suitable booking provider. Create the link in the Stay22 Hub; no API key or custom backend is needed for a normal generated link.
- **Maps:** an interactive accommodation map embedded as an iframe. Create the map in the Stay22 Hub, choose its destination and display settings, then copy the generated embed code. The map includes affiliate tracking through the Hub-created integration.

Official Stay22 documentation says there are no upfront fees or subscription and no approval is required to sign up. A booking is tracked to the partner account when a visitor books through an eligible Stay22 path. Do not promise a commission amount or a booking outcome.

### Account and integration steps

1. Open [Stay22 Hub](https://hub.stay22.com/) and create the Fly Home Safari partner account.
2. Choose a permanent Affiliate ID (AID) representing Fly Home Safari. Stay22 says the AID is permanent, so choose carefully.
3. In the Hub, open the Allez generator and create a tracked accommodation link for a test destination. Use the Hub-generated link; do not manually invent an AID or tracking URL.
4. In the Hub, open **Manage my Maps** and create a test map centered on a destination. Add optional points of interest only when useful.
5. Use **Copy Embed Code** to obtain the actual iframe code.
6. Send the generated Allez link and iframe code to the site maintainer for integration. The public website does not need a Stay22 API key for these standard Allez and Maps placements.
7. Test the map display and outbound booking click on desktop and mobile. Confirm the click appears in Stay22 Hub reporting.
8. Once verified, repeat the map placement for the relevant destination guides and replace the current untracked hotel handoff only where the tracked link has been tested.

### Important implementation rule

Do not publish a placeholder AID, sample iframe, or guessed Allez URL. The production AID and iframe must come from the actual Fly Home Safari Stay22 Hub. Keep existing Booking.com and Expedia links clearly described as direct, untracked links until a real tracked replacement is tested. A Stay22 API key is only needed if we later choose to build a custom API integration; it must be kept server-side and never placed in public HTML or JavaScript.

### Official Stay22 documentation

- [Developer overview](https://dev.stay22.com/docs)
- [Maps overview and iframe setup](https://dev.stay22.com/docs/maps)
- [Allez overview and supported providers](https://dev.stay22.com/docs/allez)
- [Quickstart](https://dev.stay22.com/docs/quickstart)
- [Stay22 FAQ](https://www.stay22.com/faqs)
- [How to create a map in the Hub](https://community.stay22.com/how-to-create-a-map)

## Other partner paths

- Agoda's affiliate programme offers links and hotel tools, but its official FAQ says applications are reviewed.
- Booking.com Demand API requires Managed Affiliate Partner status, Partner Centre access, an API token and affiliate ID.
- Expedia Rapid API requires partner status and launch-readiness checks.

## Launch safeguards

- Do not describe direct Booking.com / Expedia search links as commission-tracked.
- Do not display sample, estimated or invented room prices or availability.
- Keep supplier credentials out of GitHub and browser JavaScript.
- Show provider cancellation, payment and booking conditions before the traveller completes a reservation.
