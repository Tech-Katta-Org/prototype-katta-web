# tech-katta-web

The Tech Katta website: courses and lessons to read, search, and a dashboard of the reader's progress (kept on their
device). It reads everything from the API at `api-v2.katta.cc` ([tech-katta-api](https://github.com/Tech-Katta-Org/tech-katta-api)).

## Stack

- **[Astro](https://astro.build), static output.** Every page is built ahead of time from the public API, so readers
  get plain HTML from a CDN: fast on a phone, nothing to run on a server, nothing to fall over. Each API response is
  fetched once per build and reused by every page that needs it.
- **TypeScript** in small browser scripts (`src/scripts/`) for what depends on the reader: progress on this device,
  search (the page and the Ctrl/Cmd K palette), feedback, the lesson drawer and the home page's lesson tabs and queue model. No
  UI framework; the pages work without JavaScript except those features.
- **Code highlighting** at build time (Shiki, built into Astro).
- Lesson text is Markdown from the API, rendered by `src/lib/markdown.ts`, which never lets raw HTML or a
  `javascript:` link through.

## Design

Tech Katta offers two tracks for now (`src/lib/library.ts`): Software Engineering Foundations, live with the Linux
commands lessons, and System Design, listed as "Coming soon". The spec is `docs/redesign.md` (look O, violet).

- **Light only.** White pages, slate ink, one accent: violet `--signal`. All colours are tokens in
  `src/styles/global.css`.
- **Type:** Lexend for headings, Inter for text, Geist Mono for labels and code, all self-hosted (`@fontsource`).
- **Landing:** a centred hero, a violet "How a lesson works" band with four tabs and a live queue model
  (`src/lib/queue.ts`, drawn by `src/scripts/how.ts`), the tracks, a dark pricing band (Pro ₹399/month, coming soon)
  and a three-column FAQ.
- **Shells** (`src/layouts/Base.astro`): `site` (home, course, dashboard, search, 404) is the header and the page; `app`
  (lesson pages) adds the course navigation (`src/components/CourseNav.astro`), a drawer below 1024px.
- **Lesson page:** a reading progress bar, the "In this lesson" box, the text, code on dark cards, then Mark as done,
  previous and next, and feedback.
- **Dashboard** (`/dashboard`, `src/pages/dashboard.astro`): a "continue" card, lessons done, minutes read and a day
  streak, every live lesson with its state, recent activity, what opens next, and "Clear my progress". The page is
  built with the lessons; `src/scripts/dashboard.ts` fills in this device's progress, with the sums in
  `src/lib/dashboard.ts` (tested).
- **Copy:** plain sentences, sentence case, no promises about features that are not built.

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
- **No sign-in for now** (owner, 2026-12-04). Progress (`tk-progress`), the last lesson opened (`tk-last-lesson`)
  and the days the reader was active (`tk-activity`, for the streak) are kept in `localStorage` by
  `src/scripts/client.ts`, so they stay on one device. The API's sign-in and progress endpoints exist but the site
  does not call them.

Set `PUBLIC_API_URL` at build time to use another API (for example `http://localhost:5100`). The CSP in `_headers`
follows it.

## Develop

```sh
nvm use          # Node 22
npm ci
npm run dev      # http://localhost:4321, pages built from the live API
npm run format && npm run lint && npm run check && npm test && npm run build
```

## Deploying

`.github/workflows/deploy.yml` builds and deploys on every push to `main`, every 3 hours (to pick up newly published
lessons), and on demand: Actions → Deploy → Run workflow (do this right after publishing lessons).

It needs one repository secret, `CLOUDFLARE_API_TOKEN`: a Cloudflare API token with **Account → Workers Scripts →
Edit** on the Tech Katta account. Without it the workflow does nothing and says so.

GitHub turns off scheduled workflows in repositories with no activity for 60 days; re-enable it under Actions if that
happens.
