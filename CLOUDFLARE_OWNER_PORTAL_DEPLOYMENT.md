# Cloudflare Owner Portal Deployment Runbook

This runbook is for the private Fly Home Safari owner portal and finance ledger. Do not expose the owner API publicly without the private owner-session authentication configured on the development branch.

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

## 4. Configure private owner login secrets

The development branch now uses an owner password plus a six-digit authenticator-app code. It no longer expects Cloudflare Access JWTs.

In the Cloudflare Worker settings, configure these values as **secrets**, not plain variables:
- `OWNER_PASSWORD`: a unique, long password used only for this owner portal.
- `OWNER_TOTP_SECRET`: a Base32 secret generated for an authenticator app. Enrol the app using a trusted authenticator setup process; never paste the secret into chat or GitHub.
- `SESSION_SECRET`: a randomly generated secret of at least 32 bytes, used to sign eight-hour HttpOnly sessions.

Configure `OWNER_EMAIL` as the exact owner email. Keep `TRAVELPAYOUTS_API_TOKEN` as a separate secret if partner imports are required.

Do not deploy until the owner has securely generated and entered these secrets in Cloudflare. The login endpoint is `POST /api/owner/login`; the API requires the signed session cookie. The portal page itself is still hosted by GitHub Pages, so the Worker API must be deployed and routed correctly before the login can work.

Login throttling is backed by the D1 table `owner_login_attempts`; the connecting IP is stored as a keyed digest rather than plain text. Apply `migrations/0002_owner_login_attempts.sql` to the existing D1 database before deployment. Run independent security review and end-to-end tests before treating this as production-ready.

## 6. Apply the owner-login migration

After confirming the existing D1 database and taking a backup, apply `migrations/0002_owner_login_attempts.sql` to add persistent login throttling. Do not recreate the database or drop existing tables.

## 7. Deploy the Worker

Only after the D1 ID, schema, environment variables, Access application, and allow policy are in place:

```bash
npx wrangler deploy --config=./wrangler-owner.toml
```

Attach the Worker route in Cloudflare to:
```
flyhomesafari.com/api/owner/*
```

Ensure the route does not conflict with another Worker route. Keep the public website on GitHub Pages; only the owner API path should be routed to this Worker.

## 8. Store the Travelpayouts token securely

Do not paste the token into chat, GitHub, HTML, JavaScript, or this configuration file.

The Travelpayouts import implementation is now present in `owner-portal-worker.js`. Store the token as a Worker secret before attempting an import. From a trusted computer authenticated to the correct Cloudflare account:

```bash
npx wrangler secret put TRAVELPAYOUTS_API_TOKEN --config=./wrangler-owner.toml
```

Enter the token only into the hidden terminal prompt. The import endpoint is `POST /api/owner/sync-travelpayouts`. It imports action records, payments, payout allocations, current balance, and next-payout snapshots for USD, EUR, and RUB. Adding a secret alone does not enable imports: the Worker must be deployed, the D1 schema applied, and the endpoint protected by Access.

## 9. Security and functional tests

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
