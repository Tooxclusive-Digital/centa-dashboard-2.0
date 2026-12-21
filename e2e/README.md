# Browser checks

Playwright runs the production build in Chrome and checks behaviour that
type checks can't see: dialogs and sheets, focus, layout on phones. CI runs
them on every pull request and before each deploy.

There's no backend. Every page is signed in as a demo HR manager, and every
API call (`/backend/...`) is answered from `fixtures/api.json`. Calls that
aren't recorded get an empty success, or the shape in `fixtures/empty.json`
for endpoints that don't answer with a plain list; outside requests are blocked.

The server checks the session too (`src/proxy.ts` keeps settings to admins
and HR), so each page also gets the recorded session as a signed cookie,
made with the web server's `AUTH_SECRET`. `signInAs(page, "manager")` or
`"employee"` swaps both for someone else (`support/app.ts`).

## Running them

```bash
npm run build          # the checks run against a production build
npx playwright install chromium   # once
npm run test:e2e
```

A failed check leaves a trace in `e2e/.results`: open it with
`npx playwright show-trace <path>/trace.zip`.

## Adding a check

Import `test`, `expect` and the helpers from `./support/app`. Every test
fails if the page throws. If a page needs an API response that isn't
recorded, record it (below) rather than writing JSON by hand.

## Re-recording the fixtures

When a page under test calls new endpoints or the API changes shape:

1. Run the backend locally against a throwaway database with the demo
   company (see the backend's `test/README.md`) and import
   `backend/test/fixtures/demo-employees.csv`.
2. Run the dashboard against it, sign in, and walk the pages the checks use,
   saving each `/backend/...` response and `/api/auth/session`.
3. Replace the tokens in the session with fake ones (`alg: none`) before
   saving to `fixtures/api.json`. Never record from production.
