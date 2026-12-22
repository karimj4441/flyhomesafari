# Cloudflare Owner Portal Deployment Runbook

This runbook is for the private Fly Home Safari owner portal and finance ledger. Do not expose the owner portal or deploy the API publicly without Cloudflare Access protection.

## Current configuration

- Worker name: `fly-home-safari-owner`
- Worker entrypoint: `owner-portal-worker.js`
- D1 binding: `DB`
- D1 database name: `fly-home-safari-owner`
- Wrangler config: `wrangler-owner.toml`
- SQL schema: `owner-portal-schema.sql`
- API path: `/api/owner/*`
- Owner portal page: `/owner-portal.html`

The production D1 database has been created in Cloudflare as `fly-home-safari-owner` with ID `343c7c7e-c087-49a1-a4f4-5427802bd056`. The repository Wrangler configuration now contains this verified ID. The six required tables have been created and the D1 console count query returned `6`.

## 1. Create the production D1 database

In Cloudflare Dashboard:
1. Open **Workers & Pages**.
2. Open **D1 SQL Database** (or **Storage & Databases → D1**).
3. Choose **Create database**.
4. Name it exactly `fly-home-safari-owner`.
5. If a location hint is offered, choose the nearest suitable available region; Cloudflare's region hint is not a promise of exact data residency.
6. Create the database and copy its database ID.

Alternatively, from a trusted computer with Wrangler authenticated to the correct Cloudflare account:

```bash
npx wrangler d1 create fly-home-safari-owner
```

Do not create a second database if this database already exists. Check the Cloudflare dashboard first.

## 2. Bind the database

Edit `wrangler-owner.toml` and replace only:

```toml
database_id = "REPLACE_WITH_D1_DATABASE_ID"
```

with the real ID copied from Cloudflare. Keep:
- `binding = "DB"`
- `database_name = "fly-home-safari-owner"`

Do not put API tokens or passwords in this TOML file.

## 3. Apply the SQL schema

From the repository working directory, after confirming the database ID and account:

```bash
npx wrangler d1 execute fly-home-safari-owner --remote --file=./owner-portal-schema.sql --config=./wrangler-owner.toml
```

Then verify the tables in Cloudflare D1 SQL console or with a read-only query:

```sql
SELECT name FROM sqlite_master
WHERE type = 'table'
ORDER BY name;
```

Expected tables:
- `bookings`
- `affiliate_actions`
- `affiliate_payouts`
- `affiliate_payout_actions`
- `commission_adjustments`
- `affiliate_balance_snapshots`

Do not run destructive `DROP TABLE` commands. Keep a backup before any future schema migration.

## 4. Configure Worker environment variables

In Cloudflare Dashboard:
1. Open **Workers & Pages**.
2. Select Worker `fly-home-safari-owner`.
3. Open **Settings → Variables and Secrets**.
4. Add these non-secret environment variables:
   - `OWNER_EMAIL`: the exact owner email allowed to access the portal.
   - `CF_ACCESS_TEAM_DOMAIN`: the team's Access domain, without `https://` or trailing slash.
   - `CF_ACCESS_AUD`: the Application Audience (AUD) tag for the Access application protecting the owner portal/API.

Do not guess the Access domain or AUD value. Copy them from the actual Zero Trust/Access application.

## 5. Protect the owner portal and API with Cloudflare Access

Create an Access self-hosted application for the production hostname and the owner portal/API paths. Protect at least:
- `flyhomesafari.com/owner-portal.html`
- `flyhomesafari.com/api/owner/*`

If the existing `/management.html` page is still used for owner operations, protect that page too. Do not rely on `noindex` as access control.

Create an allow policy for the exact owner email only. Avoid broad rules such as allowing everyone, all authenticated users, or an entire email domain unless intentionally required. Verify the Access application issues a JWT whose issuer, audience, expiry, and email match the Worker checks.

Cloudflare Access for Workers can protect a specific hostname or path. Confirm the selected application type and policy match the route actually used by this Worker.

## 6. Deploy the Worker

Only after the D1 ID, schema, environment variables, Access application, and allow policy are in place:

```bash
npx wrangler deploy --config=./wrangler-owner.toml
```

Attach the Worker route in Cloudflare to:
```
flyhomesafari.com/api/owner/*
```

Ensure the route does not conflict with another Worker route. Keep the public website on GitHub Pages; only the owner API path should be routed to this Worker.

## 7. Store the Travelpayouts token securely

Do not paste the token into chat, GitHub, HTML, JavaScript, or this configuration file.

The Travelpayouts import implementation is now present in `owner-portal-worker.js`. Store the token as a Worker secret before attempting an import. From a trusted computer authenticated to the correct Cloudflare account:

```bash
npx wrangler secret put TRAVELPAYOUTS_API_TOKEN --config=./wrangler-owner.toml
```

Enter the token only into the hidden terminal prompt. The import endpoint is `POST /api/owner/sync-travelpayouts`. It imports action records, payments, payout allocations, current balance, and next-payout snapshots for USD, EUR, and RUB. Adding a secret alone does not enable imports: the Worker must be deployed, the D1 schema applied, and the endpoint protected by Access.

## 8. Security and functional tests

Before using real customer or commission records:
1. Open `https://flyhomesafari.com/owner-portal.html` in a private browser session.
2. Confirm Cloudflare Access requires sign-in.
3. Sign in with the authorized owner email.
4. Confirm a different email is denied.
5. Request `/api/owner/report` and `/api/owner/finance` while signed in; confirm the endpoints return JSON.
6. Request `/api/owner/finance` without Access authentication; confirm it returns 401/403 and no financial data.
7. Confirm the Worker logs contain no secrets or JWT values.
8. Confirm the finance page displays no imported totals until real partner data has been imported.
9. Run `POST /api/owner/sync-travelpayouts` from the authenticated owner portal and verify imported counts.
10. Compare action totals, payment records, balances, and next-payout snapshots with Travelpayouts.
11. Run the import a second time and confirm upserts prevent duplicates.
12. Confirm the public homepage and normal flight search still work.

## Important current limitations

- The D1 database and six required tables have now been created and verified. The Worker, DNS route, and Access settings still need configuration and live verification.
- The importer and finance endpoint are implemented in the repository, but have not been tested against a live Travelpayouts token or deployed Cloudflare D1 database.
- Payout allocations are stored for reconciliation but are not currently presented as a detailed allocation report in the dashboard.
- The balance and next-payout values are partner snapshots, not confirmed cash receipts.
- Do not treat the owner portal as production-ready until all access and unauthenticated-denial tests pass.

## Official Cloudflare documentation

- [D1 getting started](https://developers.cloudflare.com/d1/get-started/)
- [Wrangler D1 commands](https://developers.cloudflare.com/workers/wrangler/commands/d1/)
- [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/)
- [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [Cloudflare Access for Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)
