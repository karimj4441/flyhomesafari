# Fly Home Safari — AI support deployment

The website currently uses guided FAQ answers. The genuine AI backend is prepared in `cloudflare-worker.js`, but it is NOT live until the owner completes the secure deployment steps below.

## What the owner needs
- A Cloudflare account.
- An OpenAI API Platform account with billing enabled and an API key.
- Access to the Fly Home Safari GitHub repository.

## Security rules
- Never paste the OpenAI API key into HTML, JavaScript served to visitors, GitHub source files, email, or chat.
- Store it only as a Cloudflare Worker secret named `OPENAI_API_KEY`.
- Set an API usage budget/limit in the OpenAI Platform billing settings.
- Do not send passwords, payment card data, one-time codes, or passport scans to the support assistant.

## Deploy the Worker
1. Sign in to Cloudflare and open Workers & Pages.
2. Create a new Worker named `fly-home-safari-support`.
3. Replace its starter code with the contents of `cloudflare-worker.js`.
4. In the Worker settings, add a secret named `OPENAI_API_KEY` and paste the API key there.
5. Deploy the Worker and keep its `workers.dev` URL.
6. Test a POST request to `/api/support` with JSON body `{"message":"How do I search for flights?"}` from the Fly Home Safari site origin. The endpoint only allows requests from `https://flyhomesafari.com`.

## Final connection
The public More Help page still needs its chat interface connected to the deployed Worker URL and tested on desktop and mobile. Do not advertise live AI support until that test succeeds.

## Important
GitHub Pages does not execute Cloudflare Worker code. The Worker is a separate secure backend. The owner must deploy it and create the API key secret; these steps cannot be completed from the static GitHub repository alone.
