# Fly Home Safari — AI support and owner portal deployment

## AI customer support
1. Create/select Worker fly-home-safari-support in Cloudflare Workers & Pages and deploy cloudflare-worker.js.
2. Worker Settings → Variables and Secrets → add OPENAI_API_KEY as a **Secret**. Never put the key in HTML, GitHub, email or chat.
3. Attach api.flyhomesafari.com to this Worker. The endpoint must be https://api.flyhomesafari.com/api/support.
4. Set OpenAI API billing limits. API calls may incur usage charges.
5. Test https://flyhomesafari.com/more-help.html with a harmless question. Verify the answer and fallback email.

## Secure owner portal
1. Create Cloudflare D1 database fly-home-safari-owner.
2. Apply owner-portal-schema.sql in the D1 Console.
3. Copy the D1 database ID into wrangler-owner.toml, replacing REPLACE_WITH_D1_DATABASE_ID.
4. Deploy owner-portal-worker.js as fly-home-safari-owner with D1 binding DB.
5. Set OWNER_EMAIL to your exact private sign-in email (not a shared inbox).
6. Route flyhomesafari.com/api/owner/* to this Worker. The hostname must be proxied through Cloudflare.
7. In Cloudflare Zero Trust → Access → Applications, protect ALL THREE https://flyhomesafari.com/management.html, https://flyhomesafari.com/owner-portal.html and https://flyhomesafari.com/api/owner/* with allow policies for your exact owner email only. Never allow Everyone or an entire public email domain.
8. Open https://flyhomesafari.com/management.html, sign in, and test that an unapproved email is denied.

## Reporting limits
The dashboard reads real records stored in D1 and starts empty. Its form allows the owner to record supplier-confirmed bookings. Airline, hotel, Travelpayouts and PayPal records will NOT appear automatically until a documented supplier API, webhook or export is connected. Commission is not independently reconciled against supplier statements. Do not enter card details, passwords or passport information. The noindex tag is not security; Cloudflare Access must be enabled.

Cloudflare security references:
- https://developers.cloudflare.com/workers/configuration/secrets/
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
