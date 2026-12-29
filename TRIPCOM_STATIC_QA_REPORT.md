# Trip.com integration — static QA report

**Date:** 28 December 2026  
**Branch:** `tripcom-affiliate-prep`  
**Status:** Static checks passed; user-reported desktop and mobile visual checks passed; live attribution checks remain pending.

## Checks completed

- Confirmed the original promotional preview HTML contains eight iframe embeds.
- Added a separate Hotels Search Box preview with the account-generated widget ID `S22820716` and tracking label `fhs_searchbox_hotels`.
- Confirmed all eight iframe IDs are unique.
- Confirmed every banner iframe URL includes Alliance ID `11870293`, Site ID `339264157`, and a distinct `trip_sub1` placement label.
- Confirmed the Hotels Search Box embed preserves the supplied Alliance ID, Site ID, widget ID and `trip_sub1` exactly; the latest account-generated size is 900 × 200.
- Confirmed the five registered deep links each include Alliance ID `11870293`, Site ID `339264157`, the expected `trip_sub1` value, and `trip_sub3=D22806408`.
- Confirmed the preview has a viewport meta tag, responsive card layout, meaningful iframe titles, and `noindex,nofollow`. The customer-facing preview contains no affiliate-disclosure copy; review applicable disclosure requirements before any live affiliate placement.
- Confirmed the preview is a standalone file on this branch and is not linked from the public homepage.
- Confirmed the branch contains seven added preparation/preview files and no deletions or production-file modifications relative to `main`; the production homepage source remains unchanged.
- User reported that the hotel search box displayed correctly in the desktop browser and that the eight-banner preview was visible on desktop and worked on mobile. These are user-reported visual checks, not independent browser automation or attribution verification.

## Hotels Search Box

The account-generated Hotels Search Box uses widget ID `S22820716`, 900 × 200 dimensions, and `trip_sub1=fhs_searchbox_hotels`. Its embed is preserved exactly in the affiliate register and separate preview file. Static URL checks do not establish that the iframe renders or that clicks are attributed.

## Important tracking distinction

The generated banner iframe URLs currently use the Alliance ID, Site ID, and placement-specific `trip_sub1` values as supplied in the prepared embeds. The five deep links additionally include `trip_sub3=D22806408`.

Do not append or alter tracking parameters on Trip.com-generated URLs without checking the Affiliate Platform's instructions. Trip.com says generated affiliate links should not be modified because parameter changes can affect tracking. Keep the original supplied embed URLs intact unless Trip.com confirms a change is supported.

## Reporting timing from Trip.com

Trip.com's official reporting FAQ states:
- Booking reports are updated on T+1 (the day after the order is placed).
- Commission reports are updated on the 5th of each month for completed bookings from the previous month.

Therefore, a widget loading is not proof of a click; a click is not proof of a booking; and a same-day empty booking report is not conclusive evidence of a tracking failure.

## Still pending — must not be marked passed

- Independently verify each of the eight widgets in a real browser on desktop and mobile. The user has reported that the preview was visible on desktop and worked on mobile, but individual iframe content and clipping have not been independently inspected.
- Click-test the widgets and deep links using a controlled, legitimate test path that does not create fake bookings or incur charges.
- Verify placement-level attribution in Trip.com reports after the platform's reporting delay.
- Confirm existing Aviasales and Stay22 searches still work after any eventual production integration.

## Release boundary

This report is documentation only. No live website file, GTM setting, GA4 setting, Trip.com account setting, or production integration has been changed. Do not merge or publish until the outstanding browser and attribution checks are completed and the exact production placements are reviewed.
