# Final Owner Finance Activation Checklist

This checklist is for the private Fly Home Safari owner finance portal. It is a deployment checklist, not proof that the Cloudflare services are already active.

## Current repository components

- Worker: `owner-portal-worker.js`
- Wrangler config: `wrangler-owner.toml`
- Database schema: `owner-portal-schema.sql`
- Owner page: `owner-portal.html`
- D1 binding expected by the Worker: `DB`
- Worker name: `fly-home-safari-owner`
- API route intended: `flyhomesafari.com/api/owner/*`

The Wrangler file now contains D1 database ID `343c7c7e-c087-49a1-a4f4-5427802bd056`. The deployment runbook records that the database was created and that six application tables were confirmed in the D1 console. These are repository/runbook records; the current live Cloudflare account, Access application, Worker deployment, route, and secrets still need live verification.

## Gate 1 — Confirm the Cloudflare zone and existing DNS

1. Sign in to the Cloudflare account that owns or will manage `flyhomesafari.com`.
2. Confirm the domain is present and its zone status is Active.
3. Inspect, record, and preserve the existing apex and `www` DNS records.
4. Preserve every MX, SPF, DKIM, and DMARC record.
5. Do not change Namecheap nameservers or DNS records until the current website and mail records are documented and a migration plan is agreed.
6. Confirm GitHub Pages remains the origin for the public website.

Stop if the zone is not active or the current DNS records are unclear.

## Gate 2 — Confirm the production D1 database

The deployment runbook records the database `fly-home-safari-owner` with ID `343c7c7e-c087-49a1-a4f4-5427802bd056`, and the Wrangler configuration contains that same ID. Before deploying, sign in to the intended Cloudflare account and confirm the database name and ID match. Do not create a duplicate. Keep the binding name as `DB`.

Never invent or guess the database ID.

## Gate 3 — Apply and verify the schema

Use a trusted computer and Wrangler authenticated to the correct Cloudflare account. From the repository directory, apply the schema to the remote database:

```bash
npx wrangler d1 execute fly-home-safari-owner --remote --file=./owner-portal-schema.sql --config=./wrangler-owner.toml
```

Then run a read-only table check:

```sql
SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;
```

Confirm these six application tables exist:

- `bookings`
- `affiliate_actions`
- `affiliate_payouts`
- `affiliate_payout_actions`
- `commission_adjustments`
- `affiliate_balance_snapshots`

Do not run destructive SQL. Keep a backup before future schema changes. Cloudflare D1 migrations can also be used for future versioned schema updates; use the migration workflow consistently rather than repeatedly applying ad-hoc changes.

## Gate 4 — Configure and verify Cloudflare Access

Create or inspect an Access application protecting both:

- `flyhomesafari.com/owner-portal.html`
- `flyhomesafari.com/api/owner/*`

Allow only the exact owner email. Configure the Worker variables using the real values from the Access application:

- `OWNER_EMAIL`
- `CF_ACCESS_TEAM_DOMAIN`
- `CF_ACCESS_AUD`

Do not guess the team domain or AUD tag. Confirm the Access JWT issuer, audience, expiry, and email match the Worker validation.

## Gate 5 — Deploy the Worker and route

After Gates 1–4 pass:

1. Confirm the D1 binding in `wrangler-owner.toml` points to the real database ID.
2. Deploy using the repository's Wrangler configuration:
   ```bash
   npx wrangler deploy --config=./wrangler-owner.toml
   ```
3. Attach only the intended API route: `flyhomesafari.com/api/owner/*`.
4. Do not route the homepage or other public pages to this Worker.
5. Confirm the public website and flight search still load.

Cloudflare Worker routes require an active zone and a proxied DNS record. Do not alter DNS solely to satisfy this step without checking the live zone and existing GitHub Pages records first.

## Gate 6 — Add the Travelpayouts secret privately

Only after confirming the Travelpayouts finance API is enabled for this account:

1. In the Cloudflare Worker settings, open **Variables and Secrets**.
2. Add `TRAVELPAYOUTS_API_TOKEN` as a secret, not a plain-text public variable.
3. Enter the token directly into Cloudflare's secret field or a trusted masked terminal prompt.
4. Never paste the token into ChatGPT, GitHub, HTML, JavaScript, or a public issue.

The importer uses Travelpayouts finance endpoints for actions, payments, payout allocations, current balance, and next payout. The official API documentation describes USD, EUR, and RUB balance currencies and the response fields used by the importer.

## Gate 7 — Controlled first import and reconciliation

1. Sign in to the owner portal using the authorized owner account.
2. Run **Import latest Travelpayouts records** once.
3. Confirm the import completes without an API or database error.
4. Compare imported action totals and states against Travelpayouts for the same currencies and reporting period.
5. Compare payout UUID, amount, currency, and paid date against the Travelpayouts payout history.
6. Compare the current balance and next payout figures against the Travelpayouts account.
7. Run the import a second time and confirm the unique source/action and source/payment keys prevent duplicate rows.
8. Confirm no imported affiliate action is double-counted as a manually entered booking.
9. Keep currencies separate; do not add USD, EUR, and RUB amounts together.
10. Treat a next-payout figure as an estimate, not proof that money has been transferred. Treat the payout history as the record of reported transfers.

If any totals differ, stop and investigate before relying on the dashboard.

## Gate 8 — Security and public-site acceptance tests

- Signed-in authorized owner can open the portal and read the finance endpoints.
- Unauthenticated API request returns 401/403 and no financial data.
- A different email is denied.
- Public visitors cannot open the owner portal.
- Worker logs do not expose the API token, JWT, or other secrets.
- Homepage, destination pages, and flight-search widget still work.
- No AI chat support is enabled as part of this activation.
- Do not claim live hotel inventory, automatic ticket issuance, or completed licensing based on this owner-finance deployment.

## Current status and stop conditions

The repository contains the Worker, finance UI, schema, and setup instructions. The runbook records the D1 database and six tables as created/verified, but the live Cloudflare zone and DNS, Access application, Worker deployment and route, Worker variables/secrets, and first API import remain unverified here. The owner portal is not production-ready until all remaining gates and security tests pass.

If Cloudflare asks for account credentials, use its own secure sign-in page. Never send passwords or API tokens in this chat.

## Official references

- Cloudflare D1 setup and deployment: https://developers.cloudflare.com/d1/get-started/
- Cloudflare D1 migrations: https://developers.cloudflare.com/d1/reference/migrations/
- Cloudflare Wrangler D1 commands: https://developers.cloudflare.com/workers/wrangler/commands/d1/
- Cloudflare Worker routes: https://developers.cloudflare.com/workers/configuration/routing/routes/
- Travelpayouts finance API: https://support.travelpayouts.com/hc/en-us/articles/5169505760402-API-of-affiliates-balance-and-payment
