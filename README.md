# tech-katta-web

The Tech Katta website: courses and lessons to read, search, and (signed in with Google) progress ticks. It reads
everything from the API at `api-v2.katta.cc` ([tech-katta-api](https://github.com/Tech-Katta-Org/tech-katta-api)).

## Stack

- **[Astro](https://astro.build), static output.** Every page is built ahead of time from the public API, so readers
  get plain HTML from a CDN: fast on a phone, nothing to run on a server, nothing to fall over. Each API response is
  fetched once per build and reused by every page that needs it.
- **TypeScript** in small browser scripts (`src/scripts/`) for what depends on the reader: sign-in state, progress,
  search (the page and the Ctrl/Cmd K palette), feedback, theme, the course drawer. No UI framework; the pages work
  without JavaScript except those features.
- **Code highlighting** at build time (Shiki, built into Astro), in light and dark.
- Lesson text is Markdown from the API, rendered by `src/lib/markdown.ts`, which never lets raw HTML or a
  `javascript:` link through.

## Design

Tech Katta is a library of courses, in the same family as internals.build and fanout.sh: a course is modules of short
lessons, read in order, with a sidebar to find your place.

- **Look:** dark by default, light on the theme toggle (remembered in `localStorage`). Instrument Sans for reading,
  Geist Mono for small uppercase labels and counters ("LESSON 05 OF 23"). Both are self-hosted (`@fontsource`). All
  colours are tokens in `src/styles/global.css`.
- **Colour belongs to the parts of a system, not the chrome.** Each kind of part has one pastel, the same in
  pictures, figures and 3D: users mist, app servers sky, load balancer lilac, cache peach, databases mint, queues
  lemon, workers lime, CDN rose (`--part-*`). Status never replaces a part's colour except failure (`--signal`, coral
  red); busy adds an amber halo, healthy a green one. These are the owner's choices from the old 3D site.
- **Shells** (`src/layouts/Base.astro`): `site` (home, search, account, 404) is the top bar and the page; `app`
  (course and lesson pages) adds the course sidebar (`src/components/CourseNav.astro`), which is a drawer below
  1024px.
- **Lesson page:** breadcrumb and counters, an "In this lesson" box (the summary), the text, then Mark as done,
  previous/next and feedback. "On this page" is a rail from 1320px and a fold-out box below that.
- **Copy:** plain sentences, sentence case, no promises about features that are not built.

### 3D (next)

The old tech.katta.cc had a 3D system as its centre: chunky matte parts on an isometric stage, built from data and
moved by scrolling. The new site brings that back as islands that load only where they are used, written from
scratch (never copied from the old repo):

- The home hero and course heroes: a system that builds itself, part by part, with floating mono status tags
  ("queue lag 2.1M messages") and a halo when a part is busy or failing.
- Scroll stories: each step sets the system's parts, colours and tags; scrolling back plays it backwards; nothing runs
  on a timer.
- Tap or click a part to see what it does.
- Inside lessons: `figure` blocks from the API, drawn in 2D or 3D.

three.js is bundled by Astro, so the CSP stays `script-src 'self'`. Phones without WebGL, and readers who prefer
reduced motion, get a still picture instead (the home page's SVG is that picture today).

## Hosting

**Cloudflare Workers static assets** (an assets-only Worker named `tech-katta-web`, `wrangler.jsonc`). There is no
Worker code: Cloudflare serves the files in `dist/`, with `dist/_headers` adding the security headers
(Content-Security-Policy with `script-src 'self'`) and caching (hashed files in `/_astro/` for a year, pages always
revalidated). `404.html` is served for unknown paths.

| Host               | What                                                    |
| ------------------ | ------------------------------------------------------- |
| `tech.katta.cc`    | The site (moved from the old Vercel site on 2026-12-03) |
| `tech-v2.katta.cc` | Same site, a second address kept for testing            |

Both are Workers custom domains on the `katta.cc` zone. To roll back to the old site, remove the
`tech.katta.cc` custom domain and add back a DNS-only CNAME, `tech` → `fd6163fe67632484.vercel-dns-017.com` (the old
Vercel project still has the domain).

## How the site talks to the API

The browser calls the API directly; there is no proxy in between.

- **Build time:** `GET /v1/courses`, `/v1/courses/:course`, `/v1/courses/:course/lessons/:lesson`,
  `/v1/lessons/latest` and `/v1/sitemap`. Only published, public data. A failed request fails the build, so a broken
  API never ships empty pages.
- **In the browser, public:** `GET /v1/search` and `POST /v1/feedback`, without credentials.
- **In the browser, signed in:** `GET /v1/me`, `GET /v1/me/progress`, `PUT /v1/me/progress/:course/:lesson`, `POST /v1/auth/logout`, `DELETE /v1/me`, all
  with `credentials: 'include'`. The session cookie belongs to `api-v2.katta.cc` and is `SameSite=Lax`; the site and
  the API are the same site (`katta.cc`), so the browser sends it. The site's origin must be listed in the API's
  `CORS_ORIGINS`.
- **Sign-in** is a plain link to `https://api-v2.katta.cc/v1/auth/google/start?returnTo=<page>`. The API handles
  Google and sends the reader back to the page they were on.

Set `PUBLIC_API_URL` at build time to use another API (for example `http://localhost:5100`). The CSP in `_headers`
follows it.

## Develop

```sh
nvm use          # Node 22
npm ci
npm run dev      # http://localhost:4321, pages built from the live API
npm run format && npm run lint && npm run check && npm test && npm run build
```

Signed-in features only work locally against a local API, because the live API does not allow `localhost` origins.

## Deploying

`.github/workflows/deploy.yml` builds and deploys on every push to `main`, every 3 hours (to pick up newly published
lessons), and on demand: Actions → Deploy → Run workflow (do this right after publishing lessons).

It needs one repository secret, `CLOUDFLARE_API_TOKEN`: a Cloudflare API token with **Account → Workers Scripts →
Edit** on the Tech Katta account. Without it the workflow does nothing and says so.

GitHub turns off scheduled workflows in repositories with no activity for 60 days; re-enable it under Actions if that
happens.
