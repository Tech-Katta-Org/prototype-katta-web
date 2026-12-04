# Site redesign: look O, violet

Spec for issue #14. Owner decision, 2026-12-04: the site takes look **O** from the owner's design canvas, a clean
marketing layout recoloured violet, built from scratch in this repo (no template bought, nothing copied). It replaces
the dark pastel look, the 3D landing ([landing.md](landing.md)) and the practice-terminal landing (look G).

**Audience:** senior and staff software and AI engineers, the readers of internals.build and fanout.sh. The copy talks
about systems under load, trade-offs and design reviews, not "your first command".

## 1. The system (tokens in `src/styles/global.css`)

- **Light only.** White pages, slate ink, hairline borders, soft shadows only on cards that float.
- **Colours:**
  - Surfaces: `--bg #FFFFFF`, `--wash #F8FAFC`, `--sunk #F1F5F9`
  - Text: `--ink #0F172A` (headings, dark bands), `--text #334155`, `--muted #475569`, `--faint #64748B`
  - Lines: `--line #E2E8F0`, `--line-strong #CBD5E1`
  - Accent: `--signal #7C3AED`, `--signal-strong #6D28D9`, `--signal-soft #C4B5FD` (the hand-drawn underline),
    `--signal-tint #F3EEFF`, `--on-signal #EDE9FE` (text on violet)
  - Terminal and code cards keep the `--term-*` set; status `--ok`, `--error`
- **Type:** Lexend for headings (500, -0.03em, line-height 1.1), Inter for text, Geist Mono for labels and code. All
  self-hosted (`@fontsource-variable/*`).
- **Shapes:** pill buttons (radius 999px; 44px min height, 50px for `.btn-lg`), cards 16–24px radius.
- **Buttons:** `.btn-primary` slate fill, `.btn-accent` violet fill, `.btn-light` white on violet bands, `.btn`
  outline.
- **Logo:** a mark of three stacked bars (slate base, violet middle, light violet top) and "tech katta" in Lexend 600.
- **Highlight:** `.signal-mark` puts one phrase in violet over a hand-drawn light-violet underline
  (`public/underline.svg`, drawn by CSS).

## 2. Shared shell (`src/layouts/Base.astro`)

Header: logo, nav (How it works, Tracks, Pricing), the search button (opens the ⌘K palette), a Dashboard link, and the
violet "Start lesson 1" pill, which becomes "Continue: <lesson>" when this device has read something (`src/scripts/home.ts`).
Footer: logo, one line, links. Lesson pages use the app shell (the course sidebar, a drawer below 1024px) and the reading progress bar.

## 3. Landing (`src/pages/index.astro`), top to bottom

1. **Hero**, centred: "Systems, explained _by building_" (the phrase in `.signal-mark`), the lede, "Start
   lesson 1, free" and "See how a lesson works", then a row of track names.
2. **How a lesson works** (`#how`), a violet band with a soft glow: four tabs (Read the idea, Change the model, Make
   the call, Prove it) switching a browser-window panel. The example is labelled as one from System Design. "Change
   the model" is a live queue: a traffic slider redraws 20 bars and Busy / Waiting / Time in queue from an M/M/1
   model (`src/lib/queue.ts`, tested; drawn by `src/scripts/how.ts`). The server renders the starting state, so the
   numbers are right before JavaScript runs.
3. **Learn it properly, and keep it**: Paths, Progress, Search.
4. **Tracks** (`#courses`): every track from `src/lib/library.ts` as a `TrackCard`, live ones linked with their lesson
   count from the API, the rest "Coming soon".
5. **Violet call to action**: "Start your first lesson today".
6. **Pricing** (`#pricing`) on a dark band: Beta (free, now) and Pro (₹399 a month, marked "Coming soon": there is no
   checkout yet).
7. **FAQ** in three columns (`src/components/Faq.astro`).

## 4. Course and lesson pages

Same tokens: modules are rounded cards with a washed header, lesson rows highlight in violet tint, progress bars are
violet, and the "next lesson" link is violet.

## 5. Copy rules

Plain sentences, sentence case. No promises about features that are not built: Pro and every track but Foundations
say "Coming soon". No testimonials, customer logos or numbers we cannot show.

## 6. Two tracks, no sign-in, a dashboard (owner, 2026-12-04)

- **Two tracks for now:** Software Engineering Foundations (live) and System Design (coming soon). Foundations offers the
  Linux commands lessons; the Git lessons are unpublished until Git is offered (API issue #43).
- **No sign-in:** no Google sign-in, account page or "save your progress" card. Progress stays in the browser.
- **Dashboard** (`/dashboard`): see the README. Same look: a violet "continue" card, white stat tiles, a track panel
  with module headers and one row per lesson (an empty ring, a violet dot when opened, a violet tick when done).
