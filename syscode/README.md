# syscode

System design practice. Version 1 runs wholly in the browser. It can use `prototype-katta-api` for accounts with one build variable.

## Run it
- `npm ci`, then `npm run dev` (http://localhost:5173/p/syscode/). `npm test`, `npm run build`.
- The build reads the API's content from `../../api-pinned` or `API_DIR` (`dev/data.mjs`, commit in `.api-ref`).

## The variable
`VITE_API_URL`: the API's origin, `https://…` or `http://localhost:…`, no path (`src/backend/address.js` stops the build otherwise).
Empty (default): no sign-in, no requests, no account code in the build (`src/main.jsx`).

## The seam
Pages use only `src/backend/index.js`. It starts as `local.js` (browser storage). With an API, `src/account/start.js` asks
`GET /v1/auth/me` once (`backend/choose.js`): signed in swaps to `backend/remote.js`, signed out stays local, a failed check shows an error.
- What the API lacks (marks, notes) stays in the browser per user id: `backend/gaps.js` lists the routes that would replace it.
- Unsaved drawings are kept per user until the server confirms them (`backend/remote.js`, `saveCanvas`).
- Tests use `test/fake-api.mjs`, written from the API's controllers. It is not the real API.

## Against a local API
In the API's `backend/` set `GOOGLE_CLIENT_ID`, `SESSION_SECRET`, `MONGODB_URI`, `FRONTEND_ORIGIN=http://localhost:5173`
(its `server.js` refuses to start without them), leave `NODE_ENV` unset so the cookie works over http, and `npm start`.
Then here: `VITE_API_URL=http://localhost:<its port> npm run dev`.

## What an API deployment must allow
- Origin `https://prototype.katta.cc` as `FRONTEND_ORIGIN`: one origin only, for CORS with cookies (`app.js`) and every write (`middleware/writeGuards.js`).
- Cookies: `tk_session` is HttpOnly, SameSite=Lax, Secure in production (`middleware/requireAuth.js`), so the API must be on `katta.cc` too.
- Google: `https://prototype.katta.cc` as an authorised JavaScript origin of the client in `GOOGLE_CLIENT_ID` (`server.js`; the page reads the id from `GET /v1/auth/config`).
- Sign-in left on (no `AUTH_DISABLED=renovate`, `config.js`): otherwise every visitor is one shared test user.
