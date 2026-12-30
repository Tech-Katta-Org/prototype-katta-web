# syscode

System design practice. Version 1 runs wholly in the browser. It can use `prototype-katta-api` for accounts with one build variable.

## Run it
- `npm ci`, then `npm run dev` (http://localhost:5173/p/syscode/). `npm test`, `npm run build`.
- The build reads the API's content from `../../api-pinned` or `API_DIR` (`dev/data.mjs`, commit in `.api-ref`).

## The variable
`VITE_API_URL`: the API's origin, `https://…` or `http://localhost:…`, no path (`src/backend/address.js` stops the build otherwise).
`SIGN_IN` in `src/flags.js` must be `true` too (off since 2026-12-30, owner); while it is `false` the address is ignored.
Empty (default): no sign-in, no requests, no account code in the build (`src/main.jsx`).

`VITE_CONTESTS=1` with `VITE_API_URL` adds the contest pages (`src/contest/`, the API's `/v1/contests`). Without both, the build has no tab, address or code for them.

## The seam
Pages use only `src/backend/index.js`. It starts as `local.js` (browser storage). With an API, `src/account/start.js` asks
`GET /v1/auth/me` once (`backend/choose.js`): signed in swaps to `backend/remote.js`, signed out stays local.
- API down (no answer in 8 s, or a 5xx): a browser not marked as signed in goes on as signed out; one that is marked (`syscode.v1.signedin`) shows an error, so its work is not written to the wrong place.
- Bookmarks and notes are in the account (`/v1/me/marks`, `/v1/me/notes`). A note there has at most 16,000 characters; signed out there is no limit.
- Unsaved drawings and notes are kept per user until the server confirms them (`backend/remote.js`, `backend/gaps.js`).
- After the first sign-in the browser's drawings, bookmarks and notes are offered to the account; nothing already there is replaced (`backend/upload.js`).
- Tests use `test/fake-api.mjs`, written from the API's controllers. It is not the real API.

## Against a local API
In the API's `backend/` set `GOOGLE_CLIENT_ID`, `SESSION_SECRET`, `MONGODB_URI`, `FRONTEND_ORIGIN=http://localhost:5173`
(its `server.js` refuses to start without them), leave `NODE_ENV` unset so the cookie works over http, and `npm start`.
Then set `SIGN_IN` to `true` in `src/flags.js`, and here: `VITE_API_URL=http://localhost:<its port> npm run dev`.

## What an API deployment must allow
- Origins `https://syscode.katta.cc,https://prototype.katta.cc` as `FRONTEND_ORIGIN`, for CORS with cookies (`app.js`) and every write (`middleware/writeGuards.js`).
- Cookies: `tk_session` is HttpOnly, SameSite=Lax, Secure in production (`middleware/requireAuth.js`), so the API must be on `katta.cc` too.
- Google: both addresses as authorised JavaScript origins of the client in `GOOGLE_CLIENT_ID` (`server.js`; the page reads the id from `GET /v1/auth/config`).
- Sign-in left on (no `AUTH_DISABLED=renovate`, `config.js`): otherwise every visitor is one shared test user.

## The problem page (`src/pages/EngineProblem.jsx`, `src/engine/`)
The canvas and the code of its parts are one design, which the judge engine (`judge-engine` repo) really runs.
- `parts.js`: what each part of the canvas is to the engine and what can be set on it. `drawing.js`: canvas and code to the engine's drawing. `fromDrawing.js`: the way back, for our solutions.
- `starter.js`: the handlers a file starts with. `files.js`: missing arrows and parts, which one press adds. `check.js` asks `/v1/engine/check` while the reader types.
- Run is a quick try (`quick: true`, nothing breaks), Submit plays every test. Code, settings and past submissions: `src/backend/benches.js`, in this browser.
- `node dev/engine.mjs <judge-engine folder>` copies the solutions and the problems' versions after a change there.
- `src/pages/Problem.jsx` and `src/code/` with the judges in the browser serve the contests only.

## Build pages (`src/build/`)
Designs that the judge engine (`judge-engine` repo) really runs, through the API's `/v1/engine`; no sign-in, no cookies.
- `content/`: the engine's `problems/<name>/statement.md` and `docs/drawing-guide.md`, copied by hand, and a starting design each.
- When the engine's `version` of a problem goes up, copy its statement again and raise `version` in `problems.js`.
- Off: `BUILD` in `src/flags.js`. Another judge for tests: `VITE_ENGINE_URL=http://localhost:<port>`.
