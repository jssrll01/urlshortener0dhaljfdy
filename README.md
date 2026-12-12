# URLink

A private URL shortener. React (Vite) front end, Google Sheets as the database through a Google Apps Script web app, and Cloudflare Pages Functions for the API and the `/:code` redirect.

## How it works

- The app is offline-first. Links are saved on the device and synced to the Sheet through `/api/sync`.
- `functions/[code].js` resolves short codes, counts clicks, and shows friendly pages for missing, expired, disabled, limit-reached and password-protected links.
- `functions/api/[[route]].js` is the authenticated API (header `x-admin-key`). The Apps Script URL and secret never reach the browser.
- `apps-script/Code.gs` is the Sheet backend. It creates `links` and `events` sheets.

## Setup

1. Create a Google Sheet and copy its ID from the URL.
2. Open script.google.com, create a project, paste `apps-script/Code.gs`.
3. Project Settings, Script properties: add `SHEET_ID` and `SECRET` (a long random string).
4. Run the `setup` function once and approve the permissions.
5. Deploy, New deployment, Web app. Execute as: Me. Who has access: Anyone. Copy the `/exec` URL.
6. In Cloudflare Pages add the environment variables below, then redeploy.
7. Open the app, go to Settings, Google Sheets connection, enter your `ADMIN_KEY` and press Test.

## Environment variables (Cloudflare Pages)

| Name | Purpose |
| --- | --- |
| `APPS_SCRIPT_URL` | The Apps Script web app `/exec` URL |
| `SHEET_SECRET` | Must equal the `SECRET` script property. Also salts password hashes |
| `ADMIN_KEY` | Access key you type in the app Settings |
| `SHORT_DOMAIN` | Optional. Domain shown on short links, e.g. `go.example.com` |

For local development copy `.dev.vars.example` to `.dev.vars`, run `npm run build`, then `npx wrangler pages dev dist`.

## Scripts

- `npm run dev` - Vite dev server (API calls fall back to local-only mode)
- `npm run build` - production build to `dist`
- `npm run icons` - regenerate PNG icons from `public/icons/*.svg`

## Notes

- Changing `SHEET_SECRET` invalidates existing link passwords.
- The `events` sheet grows with every click. Archive old rows occasionally.
- After editing `Code.gs`, create a new deployment version in Apps Script.
