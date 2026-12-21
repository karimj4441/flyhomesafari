# Fly Home Safari — support and owner portal deployment

## Public AI support Worker

1. Deploy `cloudflare-worker.js` as the Worker `fly-home-safari-support`.
2. Attach the custom domain `api.flyhomesafari.com`.
3. Add `OPENAI_API_KEY` as a Production Secret in Worker Settings → Variables and Secrets. Never commit it to GitHub.
4. Confirm the key has API access and configure a suitable API spending limit. ChatGPT subscriptions do not pay for API usage.
5. Test `https://api.flyhomesafari.com/health` and then submit a harmless general question at `https://flyhomesafari.com/more-help.html`.
6. The Worker accepts browser calls only from `https://flyhomesafari.com`.

## Private owner portal — secure deployment

The owner portal source now validates the Cloudflare Access JWT cryptographically. A Cloudflare Access policy alone is not the only check: the Worker also verifies the signed assertion, issuer, audience, expiry and exact owner email.

1. Create a Cloudflare D1 database named `fly-home-safari-owner`.
2. Apply `owner-portal-schema.sql` in the D1 Console.
3. Copy the database ID into `wrangler-owner.toml`, replacing `REPLACE_WITH_D1_DATABASE_ID`.
4. Deploy `owner-portal-worker.js` as `fly-home-safari-owner` with the D1 binding named `DB`.
5. Set these Worker environment variables:
   - `OWNER_EMAIL`: exact owner email address.
   - `CF_ACCESS_TEAM_DOMAIN`: your Cloudflare Access team domain, e.g. `your-team.cloudflareaccess.com`, without protocol.
   - `CF_ACCESS_AUD`: the Application Audience (AUD) tag from the Access application.
6. In Cloudflare Zero Trust → Access → Applications, create a self-hosted application protecting:
   - `https://flyhomesafari.com/management.html`
   - `https://flyhomesafari.com/owner-portal.html`
   - `https://flyhomesafari.com/api/owner/*`
7. Set the allow policy to the exact owner email only. Do not allow Everyone or an entire public email domain.
8. Add the Cloudflare Worker route `flyhomesafari.com/api/owner/*` to the owner Worker. The hostname must be proxied through Cloudflare for Worker routes.
9. Test the owner login, test that a different identity is denied, and confirm that the D1 report and booking form work before entering real business data.

A `noindex` tag is not security. Do not use the owner portal until the Access application, Worker route, D1 binding and exact owner allow policy have all been verified.

## Reporting limitations

The dashboard reads only records entered into D1. Airline, hotel, Travelpayouts and PayPal records do not appear automatically until an official supplier API, webhook or verified export is connected. Commission totals are owner-entered and are not independently reconciled against supplier statements.

## Website, affiliate and search status

- Flight search uses the Travelpayouts widget configured with widget ID `26125`.
- Hotel search is not live; the website must continue to state this clearly until a hotel partner integration is approved and tested.
- Travelpayouts confirmed the website verification and program matching by email. Program-specific approval and Drive activation still need to be checked in the Travelpayouts dashboard.
- The sitemap is `https://flyhomesafari.com/sitemap.xml`; submit it in Google Search Console after signing in to the verified property.

## Official technical references

- https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/
- https://developers.cloudflare.com/workers/configuration/secrets/
- https://developers.cloudflare.com/workers/configuration/routing/routes/
- https://developers.cloudflare.com/d1/
- https://platform.openai.com/docs/api-reference/responses
