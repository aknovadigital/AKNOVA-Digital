# AKNOVA Business Manager — Cloudflare edition

The public website in the repository root is unchanged. The private admin UI is at `/admin/`; its data API runs on Cloudflare Workers + D1 and is protected by Cloudflare Access.

## Architecture
- GitHub Pages: existing public AKNOVA website and static admin UI.
- Cloudflare Worker: private JSON API (`worker/src/index.js`).
- Cloudflare D1: clients, projects, payments, expenses and invoices.
- Cloudflare Access: owner email allowlist. The Worker independently verifies the Access JWT signature, audience and exact owner email.

## Deploy
1. From `worker/`, run `npm install`.
2. Create D1: `npx wrangler d1 create aknova-business`.
3. Put the returned database_id into `worker/wrangler.toml`.
4. Apply schema: `npx wrangler d1 execute aknova-business --remote --file=./schema.sql`.
5. Deploy: `npx wrangler deploy`.
6. In Worker Settings > Variables and Secrets set:
   - `ACCESS_TEAM_DOMAIN`: your Cloudflare Access team hostname, e.g. `your-team.cloudflareaccess.com` (hostname only).
   - `ACCESS_AUD`: the Access application's AUD tag.
   - `OWNER_EMAIL`: exact authorised owner email.
   - `ALLOWED_ORIGINS`: exact browser origin hosting the admin page, e.g. `https://aknovadigital.github.io`.
7. In Cloudflare Zero Trust > Access > Applications, create a Self-hosted application for the Worker hostname (protect the whole hostname). Add an Allow policy for only the owner email. Require MFA. The API also checks the owner email itself.
8. Copy `admin/config.example.js` to `admin/config.js` locally and set `apiBase` to the protected Worker URL. The `config.js` file is git-ignored. Do not commit environment-specific configuration.
9. Push the admin static files to the branch deployed for GitHub Pages, then visit `/admin/`. Open secure sign-in, authenticate via Cloudflare Access, return to the admin tab and retry.

## Notes
- Do not put D1 credentials, Access secrets or any private Worker secret in browser JavaScript.
- Cash, UPI and bank payments are supported. Payment creation returns a unique receipt number.
- Invoices are non-GST by default. GST is not calculated or represented as charged. Configure GST only after registration and appropriate professional confirmation.
- The current interface supports adding and listing records and printing invoices/receipts. Editing/deleting and richer invoice line items are later enhancements.
- The existing public homepage file has not been changed.

## Local development
`cd worker && npm install && npx wrangler dev`. For real authentication, test against the deployed Access-protected hostname.
