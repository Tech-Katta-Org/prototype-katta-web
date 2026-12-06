# Tech Katta website: the prototype copy

**This repo is for experimenting.** It is a copy of `Tech-Katta-Org/tech-katta-web` at `48d6571` (2026-12-05, with
its history), served at **https://proto.katta.cc** (also reached from prototype.katta.cc/p/main). Its API is
`yashbhoomkar/prototype-katta-api`. Production stays `tech-katta-web` → tech.katta.cc; nothing here changes it. The
copy is kept out of search engines (robots.txt and `X-Robots-Tag: noindex`, added by the Deploy workflow).

Tech Katta's system design lab: draw a system on a canvas, run it against traffic, failures and a monthly budget,
see what broke, and watch it again in 2D and 3D. Lessons teach the ideas around it. (The one-minute drills and the
decision guides are hidden at launch: their pages still answer at `/drills` and `/guides`, but nothing links to them,
the sitemap leaves them out and they carry noindex; owner, 2026-12-06.)

This code came from `yashbhoomkar/tech-katta` at `e24b8f3` (2026-12-01), with its history (owner decision of
2026-12-05; `Tech-Katta-Org/context` `06-PLAN.md`, phase 2). The earlier library website (Astro) that lived here ends
at commit `256140c`.

## What is where

| Path | What |
|---|---|
| `frontend/site3d/` | The whole site: plain ES modules, no framework. `scripts/app.js` routes by path; pages are in `scripts/pages/`; three.js loads lazily |
| `frontend/next/` | React islands the pages mount: the canvas workspace, the judge screens, Replay and Practice. End-to-end specs in `e2e/` |
| `frontend/src/` | The canvas (`lab/`), the problem workspace (`solve/`), figures and most unit tests. Its judge files re-export `packages/engine` |
| `frontend/hosting/` | Routing and headers (`routes.json`), the page shell at every address (`switch.mjs`), Cloudflare files, a local server |
| `tools/` | `indexnow/` (tell search engines about new pages), `og/` (the link preview image), `tts/` (narration) |
| `Design.md`, `HOSTING.md` | The design system; where each part runs and how to move it (written when the site and API were one repo) |
| `.api-ref`, `scripts/shared.sh` | The `tech-katta-api` commit this site is built against, and the script that copies its shared parts in |

## Shared with the API

The browser judges a design with the same code as the server, and the build makes pages from the same content the
API serves. Those parts live in `Tech-Katta-Org/tech-katta-api`, and this repo uses copies:

| Part | Used here for |
|---|---|
| `packages/engine/` | The judge and canvas model (`frontend/src` re-exports it) |
| `content/` | The build's problem pages; many unit tests |
| `backend/` | The build reads `backend/src/services/content/public.js`; the end-to-end tests start the API |

`scripts/shared.sh <tech-katta-api checkout>` copies them beside `frontend/`. The checkout must be at the commit in
`.api-ref`. They are never committed. CI does the same with the secret `API_REPO_TOKEN` (read-only Contents on
`tech-katta-api`). After a judge or content change in `tech-katta-api`, update `.api-ref` here in a PR.

## Run locally

```bash
git clone <tech-katta-api> ../tech-katta-api && git -C ../tech-katta-api checkout "$(cat .api-ref)"
scripts/shared.sh ../tech-katta-api

# API on :8787 (sign-in off), from the copy
(cd backend && npm ci && SIGNIN_REQUIRED=0 NODE_ENV=production PORT=8787 FRONTEND_ORIGIN=http://localhost:4173 node src/server.js) &

# Site on :4173, built and served the way the host serves it
cd frontend && npm ci && npm run build && node hosting/serve-local.mjs dist 4173 hosting/routes.json
```

The site always calls `https://tech-api.katta.cc`. To use the local API, reroute `https://tech-api.katta.cc/**` to
`http://127.0.0.1:8787` in the browser (the Playwright specs do this in `frontend/next/e2e/api.ts`).

## Test

```bash
cd frontend && npm test                 # the judge, canvas, site3d and hosting unit tests
cd frontend && npm run check:islands    # islands: typecheck, lint, unit tests
cd frontend/next && npm run e2e         # the real site end to end, desktop and phone
```

Rules for the unit tests (owner, 2026-12-06: "Keep only the ones which are required"):

- **A test guards something the site serves or builds,** or the judge the API runs, or keeps the problems fair when
  their content or the judge changes (calibration, sweeps). Check how code is loaded before calling it unused: the
  3D files are loaded by address (`import(BASE + "replay3d.js")`), not by an import a search finds.
- **One test per rule, not one per problem.** A rule checked on every problem loops inside one test and names each
  problem that breaks it (`everyProblem` in `src/judge/solutions.test.js`).
- **Each test says its intent:** an `// Intent:` line above it says what would break for a learner or the owners if it
  failed, and each file starts with `// Intent of this file:`.

## Deploy

Every push to `main` that changes the site deploys it: the **Deploy** workflow builds with `npm run build:cloudflare`
and deploys to the Cloudflare Worker `prototype-katta-web`, which serves `proto.katta.cc`. It can also be run by hand.
It needs one repository secret, `CLOUDFLARE_API_TOKEN` (Account → Workers Scripts → Edit). The shared parts come
from the public repo `yashbhoomkar/prototype-katta-api`, so no token is needed to read them.
