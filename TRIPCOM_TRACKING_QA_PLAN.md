# Trip.com tracking and measurement plan — Fly Home Safari

**Status:** Planning only. No GTM, GA4, website, or Trip.com account settings have been changed.

## What is already in place

The Trip.com affiliate links and widgets use the account's:
- Alliance ID: `11870293`
- SID / Site ID: `339264157`
- `trip_sub1`: a placement label
- `trip_sub3`: `D22806408` on the deep links supplied in the project

The placement label is the most useful dimension for distinguishing which Fly Home Safari area generated an affiliate click. Keep labels short, stable, lowercase, and unique by placement.

## Placement register

| Placement | `trip_sub1` value | Product |
|---|---|---|
| Flight search referral | `fhs_flights` | Flights |
| Flight + hotel referral | `fhs_flight_hotel` | Packages |
| Hotel referral | `fhs_hotels` | Hotels |
| Attraction referral | `fhs_attractions` | Tours & tickets |
| General homepage referral | `fhs_homepage` | Homepage |
| Static homepage banner | `fhs_banner_homepage` | Homepage banner |
| Static flight banner | `fhs_banner_flights` | Flights banner |
| Static hotel banner | `fhs_banner_hotels` | Hotels banner |
| Static attraction banner | `fhs_banner_attractions` | Attractions banner |
| Dynamic London hotel banner | `fhs_dynamic_hotels` | Hotels |
| Dynamic flight banner | `fhs_dynamic_flights` | Flights |
| Dynamic Paris hotel banner | `fhs_dynamic_hotels_paris` | Hotels |
| Dynamic train banner | `fhs_dynamic_trains` | Trains |
| Hotels Search Box | `fhs_searchbox_hotels` | Hotels search |

## Important distinction: site analytics versus affiliate attribution

These are separate systems:

1. **GA4 / GTM** can measure activity on Fly Home Safari, such as a user selecting a partner link or clicking a banner.
2. **Trip.com affiliate reporting** is the source of truth for Trip.com-attributed clicks, eligible bookings, cancellations, commission, and payout status.

A GA4 outbound click is not a Trip.com booking. A widget being visible or loaded is not proof that a user clicked it. A click is not proof of a booking. A booking is not necessarily commission-eligible until Trip.com confirms its status.

## Proposed GA4 event names

If a future, separately approved website/GTM change is made, use a single consistent outbound event:

- Event: `affiliate_outbound_click`
- Parameters:
  - `affiliate_partner`: `trip_com`
  - `affiliate_product`: `flights`, `flight_hotel`, `hotels`, `attractions`, `trains`, or `homepage`
  - `affiliate_placement`: exact `trip_sub1` value
  - `link_type`: `deep_link`, `static_banner`, `dynamic_banner`, or `search_box`
  - `destination`: a non-personal label where known, such as `london_paris`, `london`, or `paris`

Do not send personal information, email addresses, phone numbers, booking references, or payment details to GA4.

## QA checklist before any live deployment

- Confirm each Trip.com iframe loads in the isolated preview on desktop and mobile.
- Confirm all outbound URLs retain the exact Alliance ID, SID, and intended `trip_sub1` value.
- Confirm each banner ID matches the corresponding Trip.com dashboard record.
- Test keyboard focus and ensure the iframe has a meaningful title.
- Check mobile overflow and page speed.
- Confirm the affiliate disclosure is visible near the promotional placement.
- Confirm that existing flight and hotel searches still work independently.
- Use Trip.com reporting after its normal reporting delay to verify clicks and later eligible bookings.
- Compare Trip.com click totals with GA4 outbound-click totals; investigate material differences rather than assuming either is wrong.
- Never use test clicks to claim revenue or commission.

## Release boundary

The current preview and this plan are on `tripcom-affiliate-prep` only. Do not merge them into `main`, enable GitHub Pages for this branch, or add the widgets to the live site without a separate review and explicit approval.
