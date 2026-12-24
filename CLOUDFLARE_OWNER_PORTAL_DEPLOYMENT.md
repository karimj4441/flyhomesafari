# Cloudflare Owner Portal Deployment Runbook

This runbook covers the private Fly Home Safari owner portal and finance ledger. The owner portal changes are on the separate `owner-portal-native-auth` branch and are not yet deployed to the live website.

## Current configuration

- Worker name: `fly-home-safari-owner`
- Worker entrypoint: `owner-portal-worker.js`
- D1 binding: `DB`
- D1 database name: `fly-home-safari-owner`
- Wrangler config: `wrangler-owner.toml`
- SQL schema: `owner-portal-schema.sql`
- Login-throttle migration: `migrations/0002_owner_login_attempts.sql`
- Authenticator replay-protection migration: `migrations/0003_owner_totp_replay_protection.sql`
- API path: `/api/owner/*`
- Owner portal page: `/owner-portal.html`

The D1 database was previously created as `fly-home-safari-owner`. Its ID in the Wrangler configuration must be checked against the Cloudflare dashboard before any remote database operation. The original six business tables were previously verified; the new login-throttle table still needs its migration applied and verified.

## 1. Verify the existing D1 database

In Cloudflare Dashboard, open **Workers & Pages → D1** and confirm the existing database named `fly-home-safari-owner`. Do not create a second database. Confirm its ID matches `wrangler-owner.toml` before running any remote command.

## 2. Verify the existing schema

The existing database should contain:
- `bookings`
- `affiliate_actions`
- `affiliate_payouts`
- `affiliate_payout_actions`
- `commission_adjustments`
- `affiliate_balance_snapshots`

Do not drop or recreate these tables. Back up the database before schema changes.

## 3. Apply the owner-login migration

After verifying the database and taking a backup, apply the new migration once:

```bash
npx wrangler d1 execute fly-home-safari-owner --remote --file=./migrations/0002_owner_login_attempts.sql --config=./wrangler-owner.toml
```

Verify the new table exists:

```sql
SELECT name FROM sqlite_master
WHERE type = 'table' AND name = 'owner_login_attempts';
```

The migration is safe to run more than once because it uses `CREATE TABLE IF NOT EXISTS`, but still verify the correct database and account first.

Apply the replay-protection migration as well:

```bash
npx wrangler d1 execute fly-home-safari-owner --remote --file=./migrations/0003_owner_totp_replay_protection.sql --config=./wrangler-owner.toml
```

Verify `owner_totp_used_steps` exists. This table prevents an accepted authenticator time-step from being reused across Worker instances.

## 4. Configure private owner login

The development branch uses an owner password plus a six-digit authenticator-app code. The owner email is configured as a Worker variable; it is not entered in the login form.

In Cloudflare Worker settings, configure:
- `OWNER_EMAIL`: the exact owner email address.
- `OWNER_PASSWORD`: a unique, long password, stored as a Worker secret.
- `OWNER_TOTP_SECRET`: a Base32 authenticator secret, stored as a Worker secret.
- `SESSION_SECRET`: a randomly generated secret of at least 32 bytes, stored as a Worker secret.
- `TRAVELPAYOUTS_API_TOKEN`: optional, stored as a Worker secret only if affiliate imports are to be enabled.

Generate the authenticator secret using a trusted authenticator setup process and enroll it in the owner's authenticator app. Never paste passwords, authenticator secrets, session secrets, or API tokens into chat, GitHub, HTML, JavaScript, or this runbook.

The Worker creates an eight-hour signed HttpOnly session cookie. The D1 table `owner_login_attempts` stores a keyed digest of the connecting IP and failed-attempt timestamps for login throttling.

## 5. Deploy the Worker only after configuration

Do not deploy until the migration and required secrets are configured and checked. From a trusted computer authenticated to the correct Cloudflare account:

```bash
npx wrangler deploy --config=./wrangler-owner.toml
```

Attach the Worker route in Cloudflare to:

```
flyhomesafari.com/api/owner/*
```

Confirm the route does not conflict with another Worker route. Keep the public website on GitHub Pages; only the owner API path should be routed to this Worker.

The native owner login is implemented by the Worker itself. Do not add a Cloudflare Access policy that blocks the login endpoint unless it is deliberately configured as an additional layer and the owner can successfully pass it. The current page does not implement Cloudflare Access JWT login.

## 6. Store the Travelpayouts token securely

Do not paste the token into chat, GitHub, HTML, JavaScript, or this configuration file.

From a trusted computer authenticated to the correct Cloudflare account:

```bash
npx wrangler secret put TRAVELPAYOUTS_API_TOKEN --config=./wrangler-owner.toml
```

Enter the token only into the hidden terminal prompt. The import endpoint is `POST /api/owner/sync-travelpayouts`. It imports action records, payments, payout allocations, current balance, and next-payout snapshots for USD, EUR, and RUB. Importing is not ready until the Worker is deployed, the D1 schema is applied, and a valid token is configured.

## 7. Security and functional tests

Before entering real customer or commission records:

1. Open `https://flyhomesafari.com/owner-portal.html` only after the new portal page and Worker route have been deployed together.
2. Confirm the page initially shows the owner sign-in form and no financial data.
3. Submit invalid credentials and confirm access is denied.
4. Submit the correct owner password and current authenticator code; confirm the owner portal opens.
5. Request `/api/owner/report` and `/api/owner/finance` without a session; confirm both return 401 and no financial data.
6. Confirm the login throttle blocks repeated failed attempts.
7. Confirm the Worker logs contain no passwords, authenticator secrets, session tokens, or API tokens.
8. Confirm the finance page shows no partner totals until real partner data has been imported.
9. Run the Travelpayouts import while signed in and verify the returned import counts.
10. Compare action totals, payment records, balances, and next-payout snapshots with Travelpayouts.
11. Run the import a second time and confirm upserts prevent duplicate records.
12. Confirm the public homepage and normal flight search still work.

## Important current limitations

- The D1 database and original six business tables were previously created and verified. The two new authentication migrations still need to be applied and verified.
- The Worker, route, and new login secrets have not been deployed or verified in production.
- The importer has not been tested against a live Travelpayouts token and production D1 database.
- Payout allocations are stored for reconciliation but are not currently presented as a detailed allocation report in the dashboard.
- Balance and next-payout values are partner snapshots, not confirmed cash receipts.
- Do not treat the owner portal as production-ready until all login, session, unauthenticated-denial, and public-site regression tests pass.

## Official Cloudflare documentation

- [D1 getting started](https://developers.cloudflare.com/d1/get-started/)
- [Wrangler D1 commands](https://developers.cloudflare.com/workers/wrangler/commands/d1/)
- [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/)
- [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
