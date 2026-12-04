# tech-katta-web

The Tech Katta website, live at **tech.katta.cc**. It is a library of short, hands-on lessons for working software
engineers. Readers can:

- read courses and lessons
- search them
- mark lessons done
- follow their progress on a dashboard

Every page is built ahead of time from the API at `api-v2.katta.cc`
([tech-katta-api](https://github.com/Tech-Katta-Org/tech-katta-api)).

- **What is offered** (owner, 2026-12-04): two tracks.
  - **Software Engineering Foundations** is live. It starts with Linux commands; the Git lessons come later.
  - **System Design** is shown as "Coming soon".
- **Sign-in:** none for now. Progress stays in the reader's browser, on one device.
- **Look:** look O, violet. The spec is [`docs/redesign.md`](docs/redesign.md).

## Pages

| Path                                 | File                                                  | What it shows                                                                                                                                                                 |
| ------------------------------------ | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                  | `src/pages/index.astro`                               | Hero, "How a lesson works" band (`components/landing/HowItWorks.astro`), "Learn it properly", the tracks, a call to action, pricing (`components/landing/Pricing.astro`), FAQ |
| `/courses/<course>`                  | `src/pages/courses/[course].astro`                    | The course: summary, modules as cards, one row per lesson with "Done" and "Up next", a progress bar and a "Continue" button                                                   |
| `/courses/<course>/lessons/<lesson>` | `src/pages/courses/[course]/lessons/[lesson].astro`   | The lesson, with the course navigation beside it (a drawer below 1024px), "On this page", Mark as done, previous and next, and feedback                                       |
| `/dashboard`                         | `src/pages/dashboard.astro`                           | The reader's progress on this device (see [Dashboard](#dashboard))                                                                                                            |
| `/search`                            | `src/pages/search.astro`                              | Full search results. The ⌘K / Ctrl K palette on every page searches the same way                                                                                              |
| `/sitemap.xml`, `/robots.txt`        | `src/pages/sitemap.xml.ts`, `src/pages/robots.txt.ts` | The sitemap, from `GET /v1/sitemap` (only courses the site builds pages for); robots.txt points to it                                                                         |
| anything else                        | `src/pages/404.astro`                                 | Not found, with links home and to search                                                                                                                                      |

The search page, the dashboard and the 404 page are `noindex`.

## Project layout

```
src/
  layouts/Base.astro        header, footer, search palette, the two shells (site, and app for lesson pages)
  pages/                    one file per route (above)
  components/
    landing/HowItWorks.astro  the violet band: four tabs over one example lesson, with a live queue model
    landing/Pricing.astro     the dark pricing band (Beta free, Pro coming soon)
    TrackCard.astro           one track: drawing, title, line, "Live · N lessons" or "Coming soon"
    Faq.astro                 three columns of questions; answers derived from the library where they can be
    CourseNav.astro           the course contents beside a lesson
    DashNav.astro             the dashboard's sidebar: sections, tracks with progress, shortcuts
    LessonBlocks.astro        draws a lesson's blocks (paragraph, heading, code, callout, image, list)
    Glyph.astro               small one-colour drawings for tracks
  lib/                      code that runs at build time, and pure code shared with the browser
    api.ts                    API client (retries, one fetch per response per build), URLs, minutes, the start lesson
    library.ts                the tracks on offer, joined to the API's courses (resolveTracks)
    dashboard.ts              the dashboard's sums: done, percent, minutes, streak, next lesson, recent activity
    queue.ts                  the M/M/1 queue model of the landing page's example
    markdown.ts, snippet.ts   safe Markdown rendering and search snippets
    text.ts, url.ts, config.ts
  scripts/                  browser scripts, bundled (no inline scripts)
    client.ts                 progress, last lesson and active days in localStorage; the API base URL
    site.ts                   every page: header button, sidebar drawer, reading progress bar, palette
    home.ts                   "Start lesson 1" becomes "Continue: <lesson>" for a returning reader
    how.ts                    the landing page's tabs, slider and decision
    course.ts, lesson.ts      progress on the course and lesson pages
    dashboard.ts              fills in the dashboard
    palette.ts, search.ts, results.ts   search
  styles/global.css         tokens, type, buttons, shared pieces
tests/                      Vitest, for everything in lib/ and the headers
build/headers.mjs           writes dist/_headers (CSP and caching)
docs/                       redesign.md (the current spec); landing.md (the retired 3D plan, kept for history)
```

## Stack

- **[Astro](https://astro.build), static output.** Every page is built ahead of time from the public API, so readers
  get plain HTML from a CDN. That makes it fast on a phone, with nothing to run on a server and nothing to fall over.
  Each API response is fetched once per build and reused by every page that needs it.
- **TypeScript** in small browser scripts (`src/scripts/`). They handle only what depends on the reader:
  - progress
  - search
  - feedback
  - the course drawer
  - the landing page's tabs and model

  There is no UI framework. The pages work without JavaScript, except for those features.

- **Code highlighting** at build time (Shiki, built into Astro).
- **Lesson text** is Markdown from the API, rendered by `src/lib/markdown.ts`. It never lets raw HTML or a
  `javascript:` link through.
- **Fonts**, self-hosted with `@fontsource-variable`:
  - Lexend for headings
  - Inter for text
  - Geist Mono for labels and code

## Design

The full spec is [`docs/redesign.md`](docs/redesign.md).

- **Light only.** White pages, slate ink, and one accent: violet `--signal` (`#7C3AED`). Every colour is a token in
  `src/styles/global.css`.
- **Shapes:** pill buttons; cards with a 16–24px radius and soft shadows.
- **Logo:** three stacked bars (slate, violet, light violet) and "tech katta" in Lexend.
- **Copy:** plain sentences in sentence case, and no promises about features that are not built:
  - Unbuilt tracks and Pro say "Coming soon".
  - There are no testimonials, customer logos or usage numbers.

## Progress, without sign-in

There is no sign-in for now (owner, 2026-12-04). `src/scripts/client.ts` keeps three things in the reader's
`localStorage`:

| Key              | Holds                                                                        | Written by                                                               |
| ---------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `tk-progress`    | course → lesson → `{ status: 'started' \| 'completed', at }` (latest change) | lesson pages: opening a lesson marks it started; Mark as done toggles it |
| `tk-last-lesson` | the last lesson opened: course, lesson and title                             | lesson pages                                                             |
| `tk-activity`    | one moment per local day on which a lesson was opened or marked done         | lesson pages; used for the day streak                                    |

Some consequences of this:

- Everything stays on one browser and one device.
- Clearing browser data clears the progress too. So does "Clear my progress" on the dashboard.
- Anything malformed is ignored when it is read.
- Course and lesson slugs are checked against `^[a-z0-9-]+$` before they are used in a link.

## Dashboard

`/dashboard` is built with every live lesson in it (title, minutes and order), so it works without JavaScript: it
lists the lessons and starts at lesson 1. `src/scripts/dashboard.ts` then reads this device's progress and fills in
the rest. The sums are in `src/lib/dashboard.ts`, and they are tested in `tests/dashboard.test.ts`.

- **Layout:** the app shell, like a lesson page. A sidebar on the left (`src/components/DashNav.astro`, a drawer
  opened by "Menu" below 1024px) and a top bar over the content.
  - **Sidebar:** links to Overview, Lessons, Activity and Coming next, with the section in view marked as you scroll;
    each track, a live one with "done/total" and a thin bar, a coming-soon one greyed with "Soon"; and the shortcuts
    Search lessons (the ⌘K palette) and All tracks. Choosing a section in the drawer closes it.
  - **Top bar:** "Your learning", the line about progress staying on this device, today's date and a ring with the
    overall percent done. It stays in view on wide screens.
- **The continue card** shows the last lesson opened, if it is not finished. Otherwise it shows the first lesson not
  finished. A new reader sees "Start here" and lesson 1. A reader who has finished everything sees "All done".
- **The numbers:**
  - lessons done (of all live lessons)
  - minutes read: the reading minutes of the finished lessons
  - the day streak: days in a row, ending today or yesterday, with a lesson opened or finished. It counts both
    `tk-activity` and the progress timestamps.
- **The track panel** shows a progress bar and "N of M lessons done · X to go". Under it, each module lists its
  lessons. Each lesson shows an empty ring when not started, a violet dot when opened, and a violet tick when done.
  The next lesson is highlighted. Screen readers hear "Opened" or "Done".
- **Recent activity** lists the last five lessons opened or finished, with "Today", "Yesterday" or a date. Until
  there is some, it says so.
- **Coming next** shows the tracks that are not live yet.
- **Clear my progress** takes two clicks. It removes all three keys.

## How the site talks to the API

The browser calls the API directly; there is no proxy in between.

- **At build time:** `GET /v1/courses`, `/v1/courses/:course`, `/v1/courses/:course/lessons/:lesson` and
  `/v1/sitemap`. These return only published, public data. A failed request fails the build, so a broken API never
  ships empty pages.
- **In the browser:** `GET /v1/search` and `POST /v1/feedback`, without credentials.
- **Not used for now:** the API's sign-in (`/v1/auth/*`) and progress (`/v1/me/*`) endpoints. They still exist in the
  API.
- **Which lessons appear:** whatever the API publishes. To hide a lesson, unpublish it in the API; the site follows
  on its next build.

### What decides which tracks appear

`src/lib/library.ts` lists the tracks on offer. Each one is either `live`, with the API course it reads, or `soon`.

- **If a live track's course is not open in the API, the build fails.** This means the site never links to a dead
  course.
- **If the API opens a course the library marks `soon`, it stays "Coming soon".** "Start lesson 1" and the lesson
  counts use live tracks only. To open a track, set it to `live` in the library.

Set `PUBLIC_API_URL` at build time to use another API, for example `http://localhost:5100`. The CSP in `_headers`
follows it.

## Develop

```sh
nvm use          # Node 22
npm ci
npm run dev      # http://localhost:4321, pages built from the live API
npm run format && npm run lint && npm run check && npm test && npm run build
```

Formatting uses Prettier with `prettier-plugin-astro`. In `.astro` files, keep expressions such as `{items.map((x) => (`
on one line, with the element on the next. Run `npm run format` before pushing.

## CI

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`. In order:

1. `format:check`
2. lint
3. `astro check`
4. tests
5. a full build from the live API
6. `wrangler deploy --dry-run`
7. `npm audit` on runtime dependencies

A separate job lints the workflows with actionlint.

Pull requests follow the org's rules (see the `context` repo):

- `Closes #<issue>` in the body.
- `/code-review` before an owner reviews.
- Squash-merge only, with CI green.

## Deploying

`.github/workflows/deploy.yml` builds and deploys:

- on every push to `main` that changes more than Markdown or `docs/`
- every 3 hours, to pick up newly published lessons
- on demand: Actions → Deploy → Run workflow. Do this right after publishing or unpublishing lessons.

It runs the tests, builds, and runs `wrangler deploy`. It needs one repository secret, `CLOUDFLARE_API_TOKEN`: a
Cloudflare API token with **Account → Workers Scripts → Edit** on the Tech Katta account. Without it, the workflow
does nothing and says so.

GitHub turns off scheduled workflows in repositories with no activity for 60 days. If that happens, re-enable it
under Actions.

## Hosting

The site runs on **Cloudflare Workers static assets**: an assets-only Worker named `tech-katta-web`, configured in
`wrangler.jsonc`. There is no Worker code. Cloudflare serves the files in `dist/`, and `dist/_headers` adds:

- the security headers, including a Content-Security-Policy with `script-src 'self'`
- caching: hashed files in `/_astro/` for a year; pages always revalidated

`404.html` is served for unknown paths.

| Host               | What                                                    |
| ------------------ | ------------------------------------------------------- |
| `tech.katta.cc`    | The site (moved from the old Vercel site on 2026-12-03) |
| `tech-v2.katta.cc` | The same site, at a second address kept for testing     |

Both are Workers custom domains on the `katta.cc` zone. To roll back to the old site:

1. Remove the `tech.katta.cc` custom domain.
2. Add back a DNS-only CNAME, `tech` → `fd6163fe67632484.vercel-dns-017.com`. The old Vercel project still has the
   domain.
