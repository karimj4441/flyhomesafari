# Stay22 Destination Map Rollout Plan

## Purpose

Prepare each Fly Home Safari destination guide for its own Stay22 accommodation map without publishing fake tracking IDs, sample maps, or unverified hotel prices.

Stay22's official Maps documentation describes an iframe map centered on a destination. The map can show nearby accommodation and route outbound booking clicks through Stay22 tracking. The recommended workflow is to create each map in the Stay22 Hub and paste the exact generated iframe code into the matching destination page.

## Prepared destination pages

Each of the 12 destination pages now has a non-visible HTML comment marker immediately before its Plan your journey section. These markers are implementation locations only; visitors do not see them.

| Destination page | Suggested Hub map name | Campaign label |
|---|---|---|
| Dubai | Fly Home Safari — Dubai Stays | dubai |
| Paris | Fly Home Safari — Paris Stays | paris |
| Zanzibar | Fly Home Safari — Zanzibar Stays | zanzibar |
| Tokyo | Fly Home Safari — Tokyo Stays | tokyo |
| London | Fly Home Safari — London Stays | london |
| Cape Town | Fly Home Safari — Cape Town Stays | cape-town |
| Istanbul | Fly Home Safari — Istanbul Stays | istanbul |
| Rome | Fly Home Safari — Rome Stays | rome |
| New York | Fly Home Safari — New York Stays | new-york |
| Nairobi | Fly Home Safari — Nairobi Stays | nairobi |
| Maldives | Fly Home Safari — Maldives Stays | maldives |
| Bangkok | Fly Home Safari — Bangkok Stays | bangkok |

The campaign labels above are suggested reporting labels only. Use them if the Stay22 Hub offers campaign naming. They are not AIDs, map IDs, or embed URLs.

## Create the maps in Stay22 Hub

For each destination:

1. Open https://hub.stay22.com/.
2. Open Manage my Maps and choose Create a New Map.
3. Use the suggested map name from the table.
4. Set the map address to the destination (for example, Dubai, United Arab Emirates or Zanzibar, Tanzania).
5. Leave start and end dates blank for evergreen destination guides unless the map is intended for a specific event or trip.
6. Keep the map useful and readable on mobile. Add points of interest only when they genuinely help visitors.
7. Save the map and use Copy Embed Code.
8. Send the exact iframe code to the site maintainer, labelled with its destination. Do not send passwords or API keys.

Stay22's Hub-generated embed is preferred over manually constructing URLs because the generated map is already associated with the partner account.

## Insert and test

Replace only the matching STAY22_MAP_SLOT comment with that destination's exact iframe code. Keep the iframe responsive, titled for accessibility, and lazy-loaded if the generated embed allows it.

For every map, verify:
- The correct destination is centered.
- The map loads on desktop and mobile.
- Accommodation results are supplied by Stay22 and display their own current availability/prices.
- An outbound property click opens the expected booking path.
- The click and later performance are visible in the Stay22 Hub.
- No map is mistakenly copied into another destination page.

Do not claim earnings until Stay22 reports tracked bookings and commissions. Do not remove the current Booking.com/Expedia handoff until the corresponding Stay22 map has been tested.

## Current status

- All 12 destination pages have map insertion markers.
- No Stay22 map is live yet.
- No AID, map ID, iframe URL, hotel prices, or tracking result has been invented.
- The site remains usable without the maps while the partner account is being configured.

## Official Stay22 references

- https://dev.stay22.com/docs/maps
- https://dev.stay22.com/docs
- https://community.stay22.com/how-to-create-a-map
- https://community.stay22.com/stay22-map-faq
- https://community.stay22.com/what-is-an-aid
