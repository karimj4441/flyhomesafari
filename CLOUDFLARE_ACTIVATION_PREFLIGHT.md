# Cloudflare Activation Preflight — Fly Home Safari

## Purpose and safety

The public website is hosted through GitHub Pages and the domain is registered and managed through Spaceship. The private owner API is intended to run on a Cloudflare Worker. Do not change DNS, nameservers, proxy settings, or mail records until the existing configuration has been inspected and a safe route plan is confirmed.

## Current repository state

- Worker name: `fly-home-safari-owner`
- Worker entrypoint: `owner-portal-worker.js`
- D1 binding: `DB`
- D1 database name: `fly-home-safari-owner`
- The repository's `wrangler-owner.toml` now contains a non-placeholder D1 database ID.
- `CLOUDFLARE_OWNER_PORTAL_DEPLOYMENT.md` records that the database was created and that six required tables were seen in a D1 count query. These are repository deployment notes; they are not a live Cloudflare account check performed during this review.
- The owner portal page, Worker API, schema, and deployment instructions are present in the repository.
- No Cloudflare account connector is available in the current working environment, so the zone, Access policy, Worker deployment, route, runtime variables, and secrets cannot be independently inspected here.

## Stage A — Read-only Cloudflare account and DNS checks

In the Cloudflare dashboard:
1. Sign in to the account that manages `flyhomesafari.com`.
2. Check whether `flyhomesafari.com` appears under **Websites / Domains** and whether its status is **Active**.
3. Open **DNS → Records** and inspect the existing apex (`@`) and `www` records. Do not edit or delete them.
4. Confirm whether the relevant DNS records are proxied (orange cloud) or DNS-only (grey cloud).
5. Open **Workers & Pages** and check whether a Worker named `fly-home-safari-owner` exists. Do not create a duplicate if it exists.
6. Check whether a Cloudflare Access application already protects `owner-portal.html` and `/api/owner/*`.

If the domain is not an active Cloudflare zone, stop. Do not change Namecheap nameservers until all existing DNS and email records have been documented and a safe migration plan is ready.

## Stage B — Confirm D1

1. Locate the D1 database named `fly-home-safari-owner`.
2. Compare its real ID with the ID in `wrangler-owner.toml`; do not create a duplicate.
3. Verify the six tables: `bookings`, `affiliate_actions`, `affiliate_payouts`, `affiliate_payout_actions`, `commission_adjustments`, and `affiliate_balance_snapshots`.
4. If the database ID or tables differ, stop and reconcile the configuration before deploying.

## Stage C — Access, Worker, and route

1. Configure Worker variables `OWNER_EMAIL`, `CF_ACCESS_TEAM_DOMAIN`, and `CF_ACCESS_AUD` from the actual Cloudflare Access application. Do not guess values.
2. Protect `flyhomesafari.com/owner-portal.html` and `flyhomesafari.com/api/owner/*` with Cloudflare Access.
3. Allow only the exact owner email.
4. Deploy `owner-portal-worker.js` using `wrangler-owner.toml` only after confirming the D1 binding and Access settings.
5. Attach only the route `flyhomesafari.com/api/owner/*` to the owner Worker. Keep the public homepage and all other paths on GitHub Pages.
6. Do not change the existing customer-support Worker or its routes.

## Stage D — Secrets and finance import

- Add `TRAVELPAYOUTS_API_TOKEN` only as a Cloudflare Worker secret, never in chat, GitHub, HTML, JavaScript, or the TOML file.
- Run the first import only after Access, Worker, D1, and token configuration are confirmed.
- Compare imported action and payout totals with the Travelpayouts dashboard by currency.
- Repeat the import and confirm unique keys prevent duplicate records.
- Treat next-payout values as partner estimates, not proof of a cash transfer.

## Stage E — Required security and functional tests

- Authorized owner email can sign in and view the portal.
- A different email is denied.
- Unauthenticated API requests return 401/403 and no financial data.
- Report and finance endpoints return expected JSON when authenticated.
- The Travelpayouts import succeeds and reconciles with the partner dashboard.
- A repeated import does not duplicate actions or payouts.
- The public homepage, flight search, and existing email records remain unaffected.

## Remaining live checks

- Cloudflare zone status, DNS records, and proxy state.
- Cloudflare Access application and exact owner-only policy.
- Worker variables and secret configuration.
- Worker deployment and `flyhomesafari.com/api/owner/*` route.
- Live API authentication, database, and finance-import tests.

Do not describe the owner portal as production-ready until every required security and functional test above passes.

## Official documentation

- [Cloudflare Worker routes](https://developers.cloudflare.com/workers/configuration/routing/routes/)
- [Cloudflare D1 getting started](https://developers.cloudflare.com/d1/get-started/)
- [Cloudflare Access for Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)
- [Travelpayouts finance API](https://support.travelpayouts.com/hc/en-us/articles/5169505760402-API-of-affiliates-balance-and-payment)
