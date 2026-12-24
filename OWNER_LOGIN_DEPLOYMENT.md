# Private owner login rollout

This branch adds a password-based owner login as an alternative to Cloudflare Access. Existing Access JWT verification remains supported as a fallback.

## Required Worker secrets / variables

Configure these on the `fly-home-safari-owner` Worker before deploying:

- `OWNER_LOGIN_EMAIL` — the owner's exact email address (Worker variable).
- `OWNER_LOGIN_PASSWORD` — a unique, strong password (Worker secret; never put it in GitHub).
- Existing D1 binding `DB` must remain attached.

The password is never stored in D1 or sent to GitHub. The Worker issues a cryptographically random session token, stores only its SHA-256 hash in D1, and sends the token in a Secure, HttpOnly, SameSite=Strict cookie with an eight-hour lifetime. Failed attempts are limited to eight per account key in fifteen minutes.

## D1 migration

Apply `owner-login-schema.sql` to the existing `fly-home-safari-owner` database before deploying the Worker. This adds only `owner_sessions` and `owner_login_attempts_v2`; it does not modify existing booking or finance tables.

## Routing and Access

The Worker still needs its existing route `flyhomesafari.com/api/owner/*`. The owner portal page must be reachable so the login form can load. If Cloudflare Access currently intercepts the page or API, its policy must be adjusted by the account owner to allow the new Worker login flow; do not disable protection for unrelated site paths.

## Verification after deployment

1. Visit `https://flyhomesafari.com/owner-portal.html`.
2. Sign in with the configured owner email and password.
3. Confirm the browser receives the session cookie and the booking report loads.
4. Confirm a wrong password is rejected and repeated failures are rate-limited.
5. Confirm logout invalidates the session and protected API requests return 401.
6. Test the finance report and Travelpayouts import separately; the import also requires the existing `TRAVELPAYOUTS_API_TOKEN` Worker secret.

Do not enter passwords or API tokens in chat, GitHub files, or screenshots.
