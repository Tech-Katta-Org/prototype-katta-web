# Tech Katta web (renovated frontend)

A basic, solid frontend for the Tech Katta API: Vite + React 18, plain CSS, a tiny history-API router, no UI kit, no markdown
library. The canvas is a 2D top-down SVG view of canvas format 1 (3D comes later).

## Run it

Node 22 (`.nvmrc`), then `npm ci`.

### With the harness (no Google, no database, nothing to configure)

```
# terminal 1: the REAL API app on an in-memory MongoDB, with a fake Google verifier, on :4000
# (needs a checkout of prototype-katta-api with `npm ci` done in its backend/; API_DIR defaults to ../../prototype-katta-api)
API_DIR=/path/to/prototype-katta-api npm run harness

# terminal 2: the site on :5173 with the dev sign-in button
VITE_DEV_SIGNIN=1 npm run dev
```

To try Submit too, start a judge-runner from the API checkout (`JUDGE_SOCKET=/tmp/judge.sock node backend/judge/runner/main.js 1`) and give the same
`JUDGE_SOCKET` to the harness; without it the harness has no submissions routes.

Open http://localhost:5173. "Dev sign-in" signs in as `dev:<name>`; only the harness accepts it. The data lives in memory and is gone when
the harness stops.

### With the real API

Run the API with `FRONTEND_ORIGIN=http://localhost:5173` (it only accepts writes from that origin), then `npm run dev`.
Sign-in then uses Google's own button; the client id comes from `GET /v1/auth/config`, never from this code.

## Environment variables

| Name | Where | Purpose |
| --- | --- | --- |
| `API_TARGET` | dev server | Where the Vite proxy sends `/v1` and `/health` (default `http://localhost:4000`) |
| `VITE_API_BASE` | build | The API's origin when it is not the page's own (empty = same origin, through the proxy). Every call uses `credentials: 'include'` |
| `VITE_BASE` | build | The path prefix the site is served under (default `/`). Router, links and assets all follow it |
| `VITE_DEV_SIGNIN` | build | `1` shows the "Dev sign-in" button. Without it the button and the `dev:` credential are not in the bundle |
| `API_DIR` | harness, tests | The prototype-katta-api checkout (default `../../prototype-katta-api`) |

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on :5173 (strict port: the API checks the page's Origin) |
| `npm run build` | Production build into `dist/` |
| `npm run build:renovate` | The hosted build, see Hosting |
| `npm test` | Unit tests (`node --test`, no browser): canvas document, search, autosave, api error mapping, paths and geometry. The test that runs the editor's output through the API's own canvas validator needs `API_DIR` and says so when it skips |
| `npm run test:contract` | Boots the harness in-process and drives it only through `src/api.js`: site, problems, components, simulate, sign-in, progress, workspace saves, a stale-version 409, delete, sign-out |
| `npm run harness` | The API on :4000 (above) |

## What each page calls

| Page | Calls |
| --- | --- |
| Every page (the shell) | `GET /v1/site`, `GET /v1/auth/me`, and once per visit the two lists the sidebar and ⌘K search share: `GET /v1/articles`, `GET /v1/problems`; signed in `GET /v1/me/progress`. `GET /v1/auth/config` and Google's script load only when the Sign in panel is opened; `POST /v1/auth/google`, `/signout`, `/signout-all` |
| Home `/` | `/v1/site` only (counts come with it) |
| Learn `/learn/:section` | nothing of their own: it reads the shared lists and progress above |
| Home `/home`, Problems `/problems` | the shared lists and progress above, plus (signed in) `GET /v1/me/profile-stats` and `GET /v1/me/activity` for the right column; filters, sort and paging happen in the browser and live in the URL query |
| Article `/learn/:section/:slug` | `GET /v1/articles/:slug`; related titles from the shared list; `PUT` / `DELETE /v1/me/progress/articles/:slug`. The old `/articles` and `/articles/:slug` redirect here (client-side, no request) |
| Problem `/problems/:slug` | `GET /v1/problems/:slug`, `GET /v1/components` (once per page load), the drawer's `GET /v1/problems` (once); `POST /v1/simulate` on Run; signed in: `GET /v1/me/progress/problems/:slug`, `PUT`/`DELETE` of it, and the workspace routes below; the Solution tab (when opened and unlocked): `GET /v1/problems/:slug/solution`; Submit sends `fromSolution` |
| Profile `/profile` | `GET /v1/me/profile-stats`, `GET /v1/me/activity?year=&tz=` (year change re-reads the calendar only); the shared lists and progress above |
| Account `/account` | `DELETE /v1/me` with the typed phrase |

### Autosave (API-DESIGN 3.3)

Every edit goes to `localStorage` at once (one key per problem: both halves and their last known server versions). Signed in, each half
is sent 2 s after edits stop and at most 10 s after the first unsaved edit, only if it changed:
`PUT /v1/me/problems/:slug/workspace/canvas` `{canvas, version}` and `.../answer` `{answer, version}`. A `409` shows
"Keep this device's copy / Use the saved copy". On load, `GET .../workspace` is compared with the local copy (rules in
`src/autosave.js`, `reconcileHalf`). On leaving the page exactly one `keepalive` request goes out: the canvas if it changed, otherwise the
answer if it changed and its body is under 63 KB. "Start over" is `DELETE .../workspace`.

## Layout

```
src/api.js            the only fetch caller; one function per route; ApiError
src/autosave.js       the save scheduler and the page-load rules (injectable clock, unit-tested)
src/canvas/doc.js     pure canvas document operations and toSaveable (exactly canvas format 1)
src/canvas/search.js  pure component search        src/canvas/geometry.js  2D maths
src/problem/          the problem page, canvas editor, sidebar, settings, run panel, workspace hook
dev/harness.mjs       the real API on an in-memory database      dev/build-renovate.mjs  the hosted build
test/                 unit tests (test/unit) and the contract test
```

## Hosting

The experiment host is `https://prototype.katta.cc/p/renovate/`, calling the API at `https://renovate-api.katta.cc`.

- **Prefix.** `VITE_BASE=/p/renovate/` makes Vite write every asset URL under the prefix, and the router and every internal link
  (header nav from `/v1/site`, ‹ › arrows, drawer, `lab` links) add `import.meta.env.BASE_URL`. A deep link such as
  `/p/renovate/problems/restaurant-search` loads and routes.
- **API origin.** `VITE_API_BASE=https://renovate-api.katta.cc`. Every call, including the save sent while the page closes, uses it with
  `credentials: 'include'`. The API must allow the page's origin (`FRONTEND_ORIGIN=https://prototype.katta.cc`) and exposes `Retry-After`,
  which the 429 message reads. The cookie is same-site (both hosts are under `katta.cc`).
- **Build.** `npm run build:renovate` builds with those two values into `dist/p/renovate/` and copies its `index.html` to `dist/index.html`.
  The dev sign-in is forced off in this build. To check it locally against the harness, set `VITE_API_BASE=http://localhost:4000` for that one run
  and serve `dist/` with an index fallback under `/p/renovate/` on port 5173 (the harness accepts that origin).
- **Worker.** `hosting/renovate.wrangler.jsonc` is a static-assets Worker named `prototype-renovate`: `dist/` as assets, unknown paths answered
  with `dist/index.html` (single-page fallback). It has no `routes`: the route `prototype.katta.cc/p/renovate*` is created once outside wrangler.
- **Deploy.** `.github/workflows/deploy-renovate.yml` runs on a push to `claude/basic-frontend` that touches `frontend/**`, or by hand:
  `npm ci`, `npm test`, `npm run build:renovate`, then `wrangler deploy`. It needs the repository secret `CLOUDFLARE_API_TOKEN` and fails
  with a clear message if it is empty. `deploy.yml` is untouched.

## Not done on purpose

3D view; undo; auto-parenting a part dropped inside a group (set the parent in the settings panel); pages for the Terms and Privacy Policy
(the sign-in line is plain text until they exist).
