# Cloudflare Activation Preflight — Fly Home Safari

## Do not change DNS until this checklist is complete

The public website is hosted through GitHub Pages and the domain was registered with Namecheap. The private owner API is intended to run on a Cloudflare Worker. A Worker route on the apex domain requires an active Cloudflare zone and a proxied DNS record. Changing nameservers or proxy settings without checking the existing GitHub Pages records can interrupt the public website.

## Stage A — Read-only account and DNS checks

In Cloudflare:
1. Sign in to the Cloudflare dashboard.
2. Check whether `flyhomesafari.com` appears under **Websites / Domains**.
3. If it appears, open its Overview page and note whether its status is **Active**.
4. Open **DNS → Records** and inspect the existing apex (`@`) and `www` records. Do not edit or delete them.
5. Confirm whether the relevant DNS records are proxied (orange cloud) or DNS-only (grey cloud).
6. Open **Workers & Pages** and check whether a Worker named `fly-home-safari-owner` already exists. Do not create a duplicate if it exists.
7. Check whether an Access application already protects `owner-portal.html` or `/api/owner/*`.

If the domain is not an active Cloudflare zone, stop here. Do not change Namecheap nameservers as part of this runbook until the existing DNS records and a safe migration plan are documented.

## Stage B — Verify the existing public website DNS before any change

Record the current Namecheap DNS values for:
- Apex domain `@`
- `www`
- Any mail records (MX, SPF, DKIM, DMARC)
- Any other active subdomains

Do not change email-related records. Preserve all records exactly if the domain is later onboarded to Cloudflare. Confirm the GitHub Pages custom-domain configuration remains valid.

## Stage C — D1 and Worker configuration

Only after confirming the correct Cloudflare account and active zone:
1. Create or locate the D1 database `fly-home-safari-owner`.
2. Confirm its real database ID.
3. Update `wrangler-owner.toml` with that ID. Never leave the placeholder.
4. Apply `owner-portal-schema.sql` to the remote D1 database.
5. Verify all six expected tables exist: `bookings`, `affiliate_actions`, `affiliate_payouts`, `affiliate_payout_actions`, `commission_adjustments`, and `affiliate_balance_snapshots`.
6. Configure Worker variables `OWNER_EMAIL`, `CF_ACCESS_TEAM_DOMAIN`, and `CF_ACCESS_AUD`.
7. Add `TRAVELPAYOUTS_API_TOKEN` as a Worker secret only after API access is confirmed.
8. Deploy the Worker.
9. Configure only the API route `flyhomesafari.com/api/owner/*` to the owner Worker, leaving all other paths served by GitHub Pages.

Cloudflare's route documentation says the hostname must be proxied and the zone active. If a Worker is the origin for a dedicated API hostname, a Custom Domain may be a better fit than a route. Do not switch architecture without updating the portal API base URL and CORS allowlist together.

## Stage D — Access security checks

Before any financial data is entered:
- Protect `/owner-portal.html` with a Cloudflare Access application.
- Protect `/api/owner/*` with an Access application/policy that sends a valid Access JWT to the Worker.
- Allow only the exact owner email.
- Set `OWNER_EMAIL` to the same email.
- Copy the actual team domain and AUD tag from the Access application.
- Test an authorized owner session and a separate unauthorized session.
- Verify unauthenticated API requests receive 401/403 and return no financial data.
- Confirm no token, password, or JWT is written to GitHub or browser JavaScript.

## Stage E — Finance import checks

The Worker importer is implemented in the repository. It requests Travelpayouts finance action data in USD, EUR and RUB, then imports payout history, payout allocations, current balance, and next-payout snapshots. The official API documentation specifies those three currencies and a maximum page size of 300 for action endpoints. This code has not yet been tested against a live token or production D1 database.

After deploying:
1. Test the import with the actual Travelpayouts API token stored as a Worker secret.
2. Compare action counts and commission values with the Travelpayouts dashboard for the same currency and date range.
3. Compare payout UUIDs, currencies, amounts, and paid dates with the payment history.
4. Confirm a second import does not create duplicates.
5. Compare current balance and next-payout snapshots with the Travelpayouts dashboard; do not interpret the expected next payout as a cash transfer.
6. Run the import a second time and confirm upserts prevent duplicate actions and payments.

## Current blockers

- No Cloudflare account/DNS/Worker/D1 configuration has been inspected or verified through the connected GitHub access.
- The repository still has a placeholder D1 database ID.
- The live DNS provider/zone status and proxy state have not been verified.
- The Worker route and Access application have not been deployed/tested.
- The Travelpayouts token and API permissions have not been configured/verified.

## Official documentation

- [Cloudflare Worker routes](https://developers.cloudflare.com/workers/configuration/routing/routes/)
- [Cloudflare routes and domains](https://developers.cloudflare.com/workers/configuration/routing/)
- [Cloudflare D1 getting started](https://developers.cloudflare.com/d1/get-started/)
- [Cloudflare Access for Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)
- [Travelpayouts finance API](https://support.travelpayouts.com/hc/en-us/articles/5169505760402-API-of-affiliates-balance-and-payment)
