# Trip.com Search Box — integration gap and next action

**Date:** 28 December 2026  
**Branch:** `tripcom-affiliate-prep`  
**Status:** Research only. No website or account settings changed.

## Finding

The current preparation includes five generated affiliate deep links, four static banners and four dynamic banners. It does **not** include a Trip.com Search Box embed.

Trip.com describes its Search Box as a separate affiliate tool that lets visitors enter travel destinations and dates on the publisher's website before continuing into Trip.com's booking path. Its official tools FAQ says the affiliate should select the destination website, optionally choose business lines and Pubref, then copy the generated Search Box code.

Official sources:
- Affiliate tools FAQ: https://www.trip.com/partners/help/faq/tools
- Affiliate programme overview: https://www.trip.com/partners/index

## Why this matters for Fly Home Safari

The live Fly Home Safari homepage already has:
- An Aviasales / Travelpayouts flight search widget.
- A Stay22 hotel search and results experience.

A Trip.com Search Box could offer another route to a supplier search, but it must not replace or cover either existing experience without deliberate review. Adding another prominent search form could also confuse visitors or make the page crowded.

## Safe next step

1. In the Trip.com Affiliate Platform, open **Affiliate Tools → Search Box**.
2. Generate a Search Box using the registered Fly Home Safari site (Site ID `339264157`).
3. Choose the relevant product lines only if the platform offers them (for example flights, hotels, or trains).
4. Copy the complete generated embed code without editing its tracking parameters.
5. Keep the code private until it can be checked in the isolated preview.
6. Test it in a real browser on desktop and mobile and confirm clicks in Trip.com reporting.
7. Only then compare it with the current Aviasales and Stay22 experience and propose one clearly defined placement.

## Release safeguards

- Do not replace the current Aviasales or Stay22 search tools.
- Do not put a Trip.com Search Box on the live homepage until its actual generated code has been checked.
- Do not invent a widget ID, tracking URL, destination, product line, or parameter.
- Do not modify the platform-generated code.
- Do not merge or deploy this research note or any Trip.com widget without the remaining browser and attribution checks and the user's approval of exact placements.

## Current status

The Search Box is a promising next integration candidate, not a completed integration. The account-generated embed code is not yet available in the project materials, so no implementation has been attempted.
