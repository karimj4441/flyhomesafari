# Fly Home Safari — AI support and owner portal deployment

## AI customer support

The repository contains the Worker source in `cloudflare-worker.js`. The production API endpoint used by the support page is:

`https://api.flyhomesafari.com/api/support`

The Worker also returns a small health response at `/` and `/health`. A browser visit to the root of the Worker should therefore show `status: ok`; the AI endpoint is POST-only and should not be tested by opening it as a normal page.

1. In Cloudflare Workers & Pages, select the existing Worker `fly-home-safari-support`.
2. Deploy the current contents of `cloudflare-worker.js` (or deploy from this repository with Wrangler).
3. Attach the custom domain `api.flyhomesafari.com`. The repository's `wrangler.toml` now declares this custom domain.
4. In Worker Settings → Variables and Secrets, confirm `OPENAI_API_KEY` exists as a **Production Secret**. Never put the key in HTML, GitHub, email or chat.
5. Keep an API spending limit enabled in the OpenAI Platform. API usage is billed separately from a ChatGPT subscription.
6. Test the health page at `https://api.flyhomesafari.com/health`.
7. Test the support form at `https://flyhomesafari.com/more-help.html` with a harmless general question. Confirm a useful answer appears and that the fallback email appears if the service is unavailable.

The public website must be served over HTTPS. The Worker allows browser requests only from `https://flyhomesafari.com`.

## Secure owner portal

The owner portal source and schema are prepared, but it is **not production-ready** until all of the following are configured:

1. Create a Cloudflare D1 database named `fly-home-safari-owner`.
2. Apply `owner-portal-schema.sql` in the D1 Console.
3. Copy the D1 database ID into `wrangler-owner.toml`, replacing `REPLACE_WITH_D1_DATABASE_ID`.
4. Deploy `owner-portal-worker.js` as `fly-home-safari-owner` with the D1 binding named `DB`.
5. Set `OWNER_EMAIL` to the exact private owner sign-in email.
6. Route `flyhomesafari.com/api/owner/*` to this Worker. The hostname must be proxied through Cloudflare.
7. In Cloudflare Zero Trust → Access → Applications, protect **all three** URLs:
   - `https://flyhomesafari.com/management.html`
   - `https://flyhomesafari.com/owner-portal.html`
   - `https://flyhomesafari.com/api/owner/*`
   
   Use an allow policy for the exact owner email only. Never allow Everyone or an entire public email domain.
8. Test that the owner can sign in and an unapproved identity is denied.

Do not enter customer or financial data into the owner portal until Access protection and the D1 connection have been verified. A `noindex` tag is not security.

## Reporting limits

The dashboard reads records stored in D1 and starts empty. Its form allows the owner to record supplier-confirmed bookings. Airline, hotel, Travelpayouts and PayPal records will **not** appear automatically until a documented supplier API, webhook or export is connected. Commission is not independently reconciled against supplier statements.

## Website and affiliate status

- Flight search uses the Travelpayouts widget configured with widget ID `26125`.
- Hotel search is not live; the website clearly tells visitors this rather than inventing availability or prices.
- Travelpayouts Drive installation/activation and program approval must be confirmed in the Travelpayouts dashboard.
- The sitemap is `https://flyhomesafari.com/sitemap.xml`; submit it in Google Search Console after signing in to the verified property.

## Cloudflare references

- https://developers.cloudflare.com/workers/configuration/secrets/
- https://developers.cloudflare.com/workers/configuration/routing/custom-domains/
- https://developers.cloudflare.com/cloudflare-one/applications/configure-apps/self-hosted-apps/
