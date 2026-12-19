# The frontend: tech.katta.cc's site with a LeetCode-style problem page

Status: **agreed; being built (2026-12-17)**. The prototype repos merge without review rounds (owner, 2026-12-17). It is the frontend partner of the backend specs in
`prototype-katta-api`: `docs/API-DESIGN.md` (routes, workspace, canvas, simulator) and `docs/JUDGE.md` (Python per
part, Run and Submit). Where this file and those disagree on an API detail, those win and this file is fixed.

Branch: `claude/basic-frontend` (never merged into `main`; served at prototype.katta.cc/p/renovate). It extends what
is already there (web #90, #91): Vite + React 18, plain CSS, the small history router, `api.js`, `autosave.js` and
the 2D canvas editor.

Owner's direction:
- "LeetCode for system design" (2026-12-15). The problem page follows **LeetCode's problem-solving layout**
  (2026-12-16 and 2026-12-17).
- The left part is the problem: its title and description. The top bar has the problem list and previous / next arrows
  (2026-12-16).
- The canvas is 3D, with a **Miro-style left sidebar** of components and services and a search bar (2026-12-16).
- **"The 3d components as we have on the tech.katta.cc currently"**, with the option to see them in 2D (2026-12-17).
- Tapping a part opens its file, where the reader writes its logic in Python. A free-text description box sits on
  every part (2026-12-16).

The layout drawing is the Claude artifact "Problem page layout". Its row "LeetCode's problem-solving layout, for system
design" is this spec drawn.

## 1. Principles

1. **LeetCode's layout, our content.** A reader who knows LeetCode should know where everything is. The code panel
   becomes the design panel (canvas plus files), and the function signature becomes the contract.
2. **Same parts as tech.katta.cc.** The 3D models, their colours and the 3D | 2D switch come from tech.katta.cc, so
   both sites look like one product.
3. **Run in the browser gives the server's answer.** Run uses the same judge code as Submit (`JUDGE.md` §6), so a
   visible test never passes in the browser and fails on Submit.
4. **Works signed out.** Everything is kept in `localStorage` first. Sign-in only adds saving to the account and
   Submit (API-DESIGN §2 rule 4).
5. **Fast first view.** The problem text and the page frame come first. The 3D engine, the editor and Python load
   when they are first needed (§10).
6. **Free.** No paid fields, gates or previews.

## 2. Stack

Kept as it is: Vite + React 18, plain CSS, the small history router (no router library, owner), `api.js` as the only
place that calls `fetch`, and `autosave.js` with injected clocks.

Added, each loaded only when needed:

| What | Why this one |
|---|---|
| `three` (npm, pinned to the version tech.katta.cc vendors) | The 3D parts are tech.katta.cc's three.js models (§5). The same library means the models port as they are |
| CodeMirror 6 with `@codemirror/lang-python` | An editor with syntax colours, completion, line markers and search, at a fraction of Monaco's size. Phones get a usable editor too |
| Pyodide (the version the API pins, `JUDGE.md` §6, today 314.0.8) in a Web Worker | Run executes the reader's Python in the browser, off the main thread |
| The judge core (`backend/judge/core/`), bundled at build time from the API commit in `.api-ref` | Run and Submit use one copy of the judge. The build fails if `.api-ref` is missing or the core doesn't bundle |

No UI kit, no CSS framework and no state library: the page's state is small and lives in a few hooks.

## 3. The site: shell, landing, dashboard, articles and problems

Owner, 2026-12-17: "a landing page refer to tech.katta.cc, dashboard page refer to tech.katta.cc, articles same as
above, problems page refer to the layout that we decided". So every page except the problem page follows
tech.katta.cc (`tech-katta-web/frontend/site3d`), rebuilt in this repo's React. It is not copied as a second site:
the pages read the prototype API (`prototype-katta-api`), whose content model differs (§3.8).

### 3.1 Routes

| Route | Page | tech.katta.cc source it follows |
|---|---|---|
| `/` | Landing (§3.3) | `pages/landing.js`, `story.js` |
| `/home` | Dashboard (§3.4) | `pages/me.js` |
| `/learn`, `/learn/:section` | Articles index (§3.5); `/learn` is Concepts | `pages/learn.js` |
| `/learn/:section/:slug` | Article (§3.6) | `pages/article.js` |
| `/problems` | Problems list (§3.7) | `pages/problems.js` |
| `/problems/:slug` | Problem page (§4) | the layout drawing |
| `/account` | Account, as built | — |
| `/profile` | Profile (§3.10), signed in | the owner's request of 2026-12-18: LeetCode's profile layout, in our look |

The old `/articles` and `/articles/:slug` addresses redirect (client-side, with `replace`) to their `/learn`
addresses, so links already shared keep working. Everything stays under the base `/p/renovate/` (`paths.js`). A
signed-in reader who opens `/` sees the landing too (tech.katta.cc does the same); "Start preparing →" and the logo's
Home link go to `/home`. After sign-in started on the landing, the page goes to `/home`.

### 3.2 The shell: header, sidebar, tab bar, footer, search, theme

All pages but the problem page share one shell (`src/shell/`). The problem page keeps its own top bar (§4.2) and no
sidebar or footer, as on LeetCode.

- **Header** (fixed, 56 px): the logo (to `/home`), **Home**, **Learn**, **Solve** (`/problems`), a search button
  showing "⌘K", the theme button (sun / moon), then **Sign in** (Google, as built) or the account menu, and the accent
  pill **Start preparing →** (to `/home`). On the landing the header is transparent over the 3D story until it
  scrolls.
- **Left sidebar** on `/home`, `/learn/*` and `/problems` (not on the landing or an article's reading column on
  phones): Home, the four article sections with "read / total" counts, Problems with "solved / total", and You
  (`/account`). Each entry has its pastel dot (§3.9). It folds to a 56 px rail; the choice is kept in `tk-side`.
  On an article page the current section's entry opens its lesson list under it, with the current lesson marked.
- **Phone tab bar** (below 760 px, replacing the sidebar): Home, Learn, Solve, You, frosted glass, fixed at the bottom,
  with the safe-area inset.
- **Footer** (landing, dashboard, articles, problems list): the logo, one line "System design practice, free while in
  beta", and links Learn, Problems, Privacy, Terms. Privacy and Terms point to tech.katta.cc's pages.
- **Search (⌘K / Ctrl+K, or the header button):** a dialog over the page. It searches article titles and deks and
  problem titles and topics, in the browser, over the two lists the site already loads (`GET /v1/articles`,
  `GET /v1/problems`), with the same normaliser as the canvas search (`canvas/search.js`). Arrow keys move, Enter
  opens, Escape closes. Results show a kind label (Concept, Component, Interview guide, Real system, Problem). No
  server search: the lists are small.
- **Theme:** `tk-theme` = `dark` | `light` | `system`, **dark by default**, as on tech.katta.cc (and LeetCode). A tiny
  inline script in `index.html` sets `data-theme` on `<html>` before the first paint, so there is no flash. The
  header button cycles dark → light; Settings (§8) offers system too.
- **Signed out:** everything is readable and the problem page runs (§1 rule 4); only progress ticks, saving to the
  account and Submit need sign-in. The sign-in button opens Google's prompt; the terms checkbox is the API's
  (`termsAccepted`).

### 3.3 Landing (`/`)

Follows tech.katta.cc's landing: a pinned, scroll-driven 3D story over one system, then a canvas glimpse, then the
call to start. Its running example is the prototype's (the food-delivery example of `GET /v1/site` `example`, with its
disclaimer shown in the footer line).

1. **The story (pinned, 4 steps).** One 3D scene of the order system the two problems use: phones → load balancer →
   order servers → `order_events` topic → notifier → orders database, plus a cache beside the menu service. Built with
   the ported 3D engine (§5.2, `world.js`), camera and highlights driven by **scroll position only** (no timers, as
   `story.js`). A progress strip shows `00 / 03`, four segments and the chapter name.
   - **Hero:** headline "System design, practised like LeetCode" / second line "Draw it, code each part, run the
     tests"; a lead of one sentence; buttons **Start preparing →** (`/home`) and **See how it works ↓**; the hint
     "Tap any part to see what it does".
   - **01 Learn:** the database lights amber as reads pile up; the cache appears and takes the load. A legend of part
     colours (chips; tapping one highlights those parts). Link "Read the concepts →" (`/learn/concepts`).
   - **02 Design:** the camera turns to the topic and the notifier; three example questions pinned to parts ("What if
     the notifier is down?"). Link "Interview guides →".
   - **03 Solve:** a heavier evening: the stress test's breaking point shown as one part going red, and the verdict
     chip "Doesn't Scale · orders_db". Buttons **Solve Order status updates →** and **All problems →**.
   - **Part cards:** tapping a part opens a card (its name, what it does, "Now:" its state in this step, "Interviewers
     ask" one question, and "Learn it →" the matching article when one exists). A pulsing ring marks the topic until
     the first tap or scroll.
2. **The canvas glimpse:** a still, framed copy of the problem page (top bar, the three panels, a Wrong Answer in the
   console) with the 3D canvas live inside it (a second small scene) and a flat HTML version beneath for 2D. Any tap
   opens `/problems/order-status-updates`. Its difficulty chip is that problem's own ("Easy", K11), spelled as every page spells a difficulty
   (`difficultyLabel`); a test compares it with the API's content.
3. **What's inside:** three cards with the real counts from `GET /v1/site` `counts`: articles by section, problems by
   difficulty, and "Run in your browser, Submit on the server".
4. **Free while in beta:** Sign in with Google (or, signed in, "Go to your dashboard →"), "Solve your first problem".
5. **Footer.**

**3D on the landing:** a poster image (`public/posters/landing-{dark,light}-{wide,phone}.webp`, rendered from the
scene by a script in `dev/`) shows first; the engine loads right after the first paint (or at once on the first scroll or a tap)
(`world-lazy.js`'s rule). With no WebGL, `tk-view-2d=1` or reduced motion, the story uses the 2D drawing of the same
system (`figure2d.js`'s top-down SVG) and steps change on scroll without camera moves. A "Try it in 2D / 3D" button
sits on the scene and writes the same keys as the canvas (§5.3).

### 3.4 Dashboard (`/home`)

Laid out as the home feed of a problem site readers already know (owner, 2026-12-18), in tech.katta.cc's look and tokens.
**No new 3D and no animation of its own** on this page (decided on tech.katta.cc for speed and calm); the cards only lift
and tilt a few degrees on hover (CSS transforms, flattened by reduced motion). Two columns from 960 px; below that the
right column moves above the main one as a compact strip.

**Main column, top to bottom:**
1. **Header:** "Your system design prep" and "N of M articles read · N of M problems solved".
2. **Two feature cards side by side:**
   - **Continue where you left off:** the newer of the problem last worked on (newest `attempted` on `/me/progress`, else
     work saved on this device) and the article after the one read last (by the read time in `/me/progress`). A new
     reader gets "Start here" with the first concept; a reader who has finished everything gets a thank-you card.
   - **Today's problem:** a deterministic pick from the reader's local date (a multiplicative hash of the day number,
     so it is the same all day for everyone and changes at midnight), with the reader's status icon and difficulty.
3. **Study paths:** one card per article section plus Problems, each with a coloured edge, a progress bar, "x/y read" (or
   "solved") and "Next: <title>"; the section with the lowest share read carries a "Weakest" tag (signed in). Each card
   links to its list.
4. **Up next:** the next three unread articles and the next three unsolved problems ("Continue · saved 2 h ago" first),
   or "Start here" for a new reader. A **Review** row (last verdict per problem) stays hidden until the submissions list exists.
5. **Recent activity** (signed in): the five newest Accepted submissions (title, difficulty, "2 h ago").
6. **Footer.**

The old "Everything" tabs are gone: the sidebar and `/learn/:section` and `/problems` already list every item.

**Right column** (`side/SideColumn.jsx`, shared with the problems list): the **solved ring** (the profile's `SolvedRing`:
solved of total by difficulty, acceptance, attempting) and a **streak card** with the current and longest streak and a
**mini heat map of the last 16 weeks** (the profile's `Heatmap` with `mini`: 11 px squares, no weekday labels, no legend).
Signed out it is one "Sign in to see what you have solved" card. On phones the column becomes a one-row strip of two
half-width cards (the ring alone; the streak number alone), above the feed; the bands and the heat map are on the profile.

**Data:** `GET /v1/articles`, `GET /v1/problems`, `GET /v1/me/progress` (signed in), the local workspace index
(`problem/local.js`) for "Continue", and, signed in, `GET /v1/me/profile-stats` (ring and recent activity) and
`GET /v1/me/activity` (streak and heat map; no `year`, so the last 365 days, cut to 16 weeks in the browser). That is
two extra requests, not one per card or row. Signed out, no tick is shown and neither extra request is made.

### 3.5 Articles index (`/learn/:section`)

Follows `learn.js`.
- **Header:** a breadcrumb (Learn / Concepts), a two-line headline per section (thin first line, heavy second line),
  a lead, and tabs **Concepts · Components · Interview guides · Real systems** with counts. On phones the tabs scroll
  sideways and swipe.
- **Groups:** the article's `group`, in the section's own order (`GROUPS` in `src/learn/sections.js`, as the live 3D
  site lists them: components regrouped by kind, an interview guide's answers as one group); a "Groups" jump nav when a
  section has more than one. A group the site doesn't know is listed last under "More", never dropped.
- **Rows** (numbered lessons, `01.03` = group 1, item 3): a done tick (signed in), the title (split at ": " into a bold
  part and a muted part), the dek on a second line, "N min", and a "New" tag for articles updated in the last 14 days.
- No search box on the page (search is ⌘K), no 3D.
- `?type=` links from the old page map to their section.

### 3.6 Article (`/learn/:section/:slug`)

The article page is tech.katta.cc's lesson page (`site3d/scripts/pages/article.js`), ported: same structure, same CSS
(`src/styles/lesson.css` for the page, `article-body.css` for the text and its blocks), the site's own tokens.
- **Reading line:** a 3 px line in the section's pastel under the header showing how far down the article the reader is.
- **Title card:** back link to the section / group, the lesson number (`01.03`), the title in two lines (bold, then muted),
  the dek, "N min read · Updated <date>" and "done". For an interview guide whose problem exists, **Solve it on the canvas →**.
- **Video:** a card with a 16:9 frame under the title card; with a video on `video.katta.cc` (`src/learn/videos.js`) it embeds
  it, otherwise the frame says the video is on its way.
- **Body:** the article's `body[]` in a panel, drawn by `src/learn/ArticleBlocks.jsx` (h2, h3, p, list, example, type,
  analogy, code, fig, table, more, lab). Figures are numbered ("FIG. 03 - ...") in reading order. **Figures:** a figure
  with a module in `src/figs/<section>/<article>.jsx` is drawn (lazy-loaded, in the page's colour variables, a portrait
  version on phones); one without shows its caption alone. The drawn modules are exactly the four tech.katta.cc draws
  (networking-essentials, redis, discord-messages, how-to-answer); adding an article's figures is dropping its module in.
  Sources (https only) follow the body.
- **Right rail** (from 1100 px): **Used in** (for a concept or component, the guides that use it, linking to the problem
  when this site has one; for a guide, what it uses; `src/learn/usedIn.js`) and **On this page** (the h2s, sticky, the
  current one marked). Below 1100 px "Used in" sits after the body and the contents fold into an `<details>` above it.
- **End of the lesson:** **Mark complete & next**, then Previous / Next cards. They walk the section only; the last
  lesson says "Done, back to <section>".
- **Lesson bar** (fixed at the bottom; on phones it takes the tab bar's place): the section, ‹ "Group 3/8" › (the middle
  button lists the group's lessons above the bar), Video, Share (the share sheet or copies the link), the done tick, and
  Next. The tick and **Mark complete** save with `PUT /v1/me/progress/articles/:slug` (signed out: opens sign-in).
- **Signed out on a paid article** (when sign-in is on): the API sends only the public part, so the page shows the first
  paragraphs fading out, the section names with a lock, and a sign-in card. A `free` article is whole for everyone.

### 3.7 Problems list (`/problems`)

Follows the problemset page pattern (owner, 2026-12-18): a main column with the filters and the table, and the same
progress column as the dashboard (§3.4) on the right. No Warm-ups tab (the prototype has no simulator incidents).

**Main column, top to bottom:**
1. **Header:** "Problems" and a one-line lead.
2. **Topic chips with counts** (most used first). A chip toggles that topic in the filter; the first 12 show, "+N more"
   expands (chosen topics always show). On phones the row is one line that scrolls sideways.
3. **Study paths:** a sideways-scrolling row of one card per article section (progress bar, "x/y read", "Next: <title>"),
   the same `PathCards` as the dashboard.
4. **Filter bar:** a search box (title, topics and number; every word must match); **Difficulty**, **Status** (Todo,
   Attempted, Solved; disabled signed out) and **Tags** (checkboxes, all chosen tags must match) dropdowns; a **sort**
   (default by number, easiest first, hardest first, title A to Z, acceptance high or low); and **Pick one**, which opens a random problem from
   the current result, preferring unsolved ones. Started-on-this-device counts as Attempted, as the icon shows it.
5. **Table** (striped rows, each row one link): status icon (✓ in a ring solved, half ring attempted, empty ring todo;
   drawn as SVG), number and title, difficulty in its colour, and the topic tags, which fade in on hover or focus.
   **Acceptance %** is the list's `acceptance` (one decimal, `—` when `null`, that is before the first judged submission),
   drawn between the topics and the difficulty and hidden on phones; its header is a button that sorts high to low and
   back, and the Sort menu has both directions (`acceptance-high`, `acceptance-low`; problems without a figure always go
   last). It costs no request per row: the API sends it in the list. Hover or focus prefetches the problem page's code chunk.
6. **Pagination:** 20 rows a page, as real links (`?page=`) with first, last and neighbouring page numbers; the table's
   top scrolls into view on a page change. A page past the end clamps to the last page.

**URL:** every control lives in the query so a reload or a shared link shows the same list: `q`, `difficulty`
(also the old `?difficulty=` links), `status`, `tags` (comma separated), `sort`, `page`. Invalid values fall back to the
default; only non-default values are written. Filter changes replace the history entry and reset the page; page links push.

**Right column:** the solved ring and the streak card with the 16-week mini heat map (`side/SideColumn.jsx`, §3.4), from
`GET /v1/me/profile-stats` and `GET /v1/me/activity`; signed out, a sign-in card.

**Phones (under 760 px):** the right column moves above the page as a two-card strip (ring; streak number); the table
becomes rows of status icon, title and difficulty (no number column, no topics, no header); the Tags menu opens as a
bottom sheet; the search box takes a full row.

**Data:** the shared `GET /v1/problems` and `GET /v1/articles` lists and `GET /v1/me/progress`, all fetched once per
visit by the shell; filtering, sorting and paging are done in the browser (`problemList.js`), so typing makes no request.

### 3.8 Content model: the articles are tech.katta.cc's own

Since 2026-12-18 (owner) the prototype's articles are tech.katta.cc's: the API serves the same JSON files
(`{section, slug, group, no, tag, access, date, title, dek, body[]}`, plus `example`, `sources`) and the pages draw them
as the live site does. There is no mapping layer for articles any more.

| field | meaning |
|---|---|
| `section` | `concepts` / `components` / `interview-questions` / `real-systems` (the old `type`, kept only to forward old `?type=` links) |
| `group` | the lesson's group; `src/learn/sections.js` says how each section lists them (presentation only, as on the live site) |
| lesson number | the position in the section's list (group index . item index) |
| `body[]` | blocks `h2 h3 p list example type analogy code fig table more lab`, drawn by `ArticleBlocks.jsx` |
| `fig` | `{id, cap}`; drawn from `src/figs/` when its article has a module, else the caption alone |
| `lab` | `to` is a tech.katta.cc problem or challenge; the API's `problem-links.json` maps it to a problem here (or none, and the card is left out) |

The API strips `practice` (the answers) and never serves it. Lesson order, groups, `SECOND` second-line titles and
reading minutes are presentation kept in the web (`sections.js`, `titles.js`), so the article files stay verbatim.

### 3.9 Look: tech.katta.cc's tokens

`src/styles/tokens.css` takes tech.katta.cc's values (`site3d/styles/app.css`): Instrument Sans, Source Serif 4,
Geist Mono (self-hosted with `@fontsource-variable`, no Google Fonts request); light page `#FAF8F5`, ink `#000`, card
`#FFF`, accent `#2F4BB3`; dark page `#121218`, card `#1C1B24`, accent `#A9BCFF`; the eight pastels with fill and edge
(sky, lilac, peach, mint, lemon, rose, lime, mist) and the part-kind map (§5.2); wrap 75rem (1200 px at the design size, see 3.9.1); pill buttons; mono
kickers; the two-weight headline. The current dark-only `styles.css` is replaced by these tokens, and the problem page
uses them too.

### 3.9.1 Scale: the page follows the device

Owner, 2026-12-19: on a 1440p monitor at 100% zoom the site looked "zoomed out": small text in a narrow column with empty space around it.
Rule: **no hard pixels for sizing.** Type, spacing, radii and layout widths are `rem`; the one number that scales them is the root font-size
in `tokens.css`, a fluid `clamp()` of the window width (CSS `zoom` is not used: it also scales `vh` and the pointer and canvas maths):

| Window width | Root size | Why |
| --- | --- | --- |
| 375 and under | 15 px (93.75%) | a comfortable phone size |
| 375 to 1280 | 15 up to 16 px, in a straight line | tablets step up smoothly |
| 1280 to 1440 | 16 px | laptops, the design size |
| 1440 to 2560 | 16 up to 25.6 px (1.0 to 1.6x), in a straight line | a wide window shows the 1440 design bigger, same proportions |
| 2560 and over | 25.6 px | capped |

Widths follow the window: `--wrap` is 75rem, `--side-w` is `clamp(12.5rem, 16.2vw, 14.5rem)`, the problem page's panels are percents with minimums
in design px (`layout.js`, converted by the page's scale). Px stays only for physical things: 1 to 2 px lines and outlines, the 999px pill
radius, SVG user units (the drawing's own viewBox scales them), the 44 px floor of `--touch` (every button, tab and field is at least that on a touch
screen), a floor for small text (`max(0.6875rem, 11px)`) and the media-query widths. Script that works in pixels (3D label gaps, divider limits, the part
card's clamps, the 2D canvas's pixels per unit) multiplies by `uiScale()` from `src/scale.js`, which reads the root size. `test/unit/scale.test.mjs` pins the
CSS curve to the script's and fails on any new pixel size in a stylesheet. The landing opening starts 7.5rem under the header (not centred), so no empty band opens above it at any height.

### 3.10 Profile (`/profile`)

Owner, 2026-12-18: "a heat map in the profile section just as LeetCode has it", and LeetCode's page layouts (articles apart) with our look and 3D
touches. Only the layout pattern is taken: no name, art, icons or assets of theirs; colours and type are the site's tokens (§3.9).

- **Signed out:** a short "Sign in to see your profile" with a Sign in button, and the sign-in panel opens by itself. **Loading:** the shared
  skeleton. Each panel loads and fails on its own (a failed summary leaves the calendar working) with the shared Retry box.
- **Left column** (264 px, sticks while the right scrolls): the **user card** (the Google picture or the initial, name, "Joined 18 Dec 2026",
  Account settings) and **Progress**: read / total for the four article sections and solved / total problems, from the shared lists and ticks.
- **Right column**, top to bottom:
  1. **Solved:** a ring of solved out of total, split into Easy / Medium / Hard arcs in the difficulty colours, the three counts against their totals,
     the acceptance rate (a dash before any finished submission) and "Attempting" when there is any.
  2. **Calendar:** "N submissions in the past year" (or "in 2025"), Active days, Max streak and (past-year view only) Current streak; the **heat map**:
     week columns (53 for a year, 54 for the rare year that needs it) by 7 rows, Sunday first, month labels over the column holding the 1st, Mon / Wed / Fri
     labels, five levels from tokens (`--heat-0..4`: 0, 1, 2 to 3, 4 to 6, 7 or more submissions) with a Less / More legend, and a year selector
     (Past year, then this year back to the join year). Hover, tap or the arrow keys show "N submissions on 18 Dec 2026". An empty year still draws the grid
     with a line saying so.
  3. **Recent accepted:** the last 10 accepted submissions, each linking to its problem with the difficulty and "N d ago"; an empty state links to Problems.
- **Phones (under 860 px):** the columns stack (card, progress, then the panels). The heat map scrolls sideways inside its own box and starts scrolled to
  the latest week; the page never scrolls sideways.
- **3D touches:** CSS only: the avatar and the ring tilt toward the pointer, lit squares are raised tiles that lift on hover. Reduced motion flattens them.
- **Data:** `GET /v1/me/profile-stats` and `GET /v1/me/activity?year=&tz=` (API-DESIGN 3.5). `tz` is the browser's zone
  (`Intl.DateTimeFormat().resolvedOptions().timeZone`) so a day is the reader's own day; the API lists only days with a submission and the page fills
  the rest from `from` to `to`. Counts come from the reader's stored submissions, which the API keeps at most 50 per problem, so a very busy history can read low.
- **Links to it:** the header account menu (Profile, above Account) and the dashboard's progress line ("Your profile →"). The route lights "You".
- **Code:** `pages/Profile.jsx`, `profile/Heatmap.jsx`, `profile/SolvedRing.jsx`, and `profile/heatmap.js` (the pure grid, level, label, year and key rules,
  unit-tested in `test/unit/heatmap.test.mjs`).

## 4. The problem page

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ Tech Katta  ☰ Problem List  ‹ ›  ⤮          ▶ Run   ⇪ Submit          ▣  ⚙  ⏱  Streak  (A) │ top bar
├────────────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Description│Answer│Submissions │ Canvas │ order_service.py × │ orders_db.py ×                 │
│ │Result                        │ [3D|2D]  3D · drag to orbit             Python   ⛶  ↺       │
│                                │ ┌────────────┬──────────────────────────────────────────┐   │
│ 1. Order status updates   ✓    │ │ Components │                                          │   │
│ [Medium] [Topics] [Read first] │ │ [search…]  │      3D parts on the floor               │   │
│                                │ │ COMPUTE    │      (client, LB, servers, cache, …)     │   │
│ Brief                          │ │  ▣ Server  │                         ┌─ part card ─┐  │   │
│ Requirements                   │ │ DATA …     │                         │ Description │  │   │
│ Constraints                    │ └────────────┴──────────────────────────┴─────────────┘  │   │
│ Contract  fn · caller · share  ├─────────────────────────────────────────────────────────────┤
│ ▸ Read first ▸ Similar         │ Testcase │ Test Result                                      │
│ ☑ Solved  Share         Saved  │ Wrong Answer   Case 1 · step 5   Output … Expected …        │
└────────────────────────────────┴─────────────────────────────────────────────────────────────┘
```

### 4.1 Panels and dividers

- **Three panels on a grey gutter:** the problem (left), the design (top right) and the console (bottom right). Each
  panel is a white card with 8 px corners and 8 px gutters, as on LeetCode.
- **Both dividers drag.** Defaults: the problem gets 38% of the width, the console 30% of the right side's height. No
  panel goes below a minimum (problem 300 px, design 360 × 240 px, console 120 px).
- **Fold and full size:** a double-click on a panel's tab bar, or its own button, makes it full size. The folded panels
  become thin bars that open again on click. Esc leaves full size.
- **The page remembers** the divider positions and which panel is folded, per reader in `localStorage`
  (`tk-layout`: one small JSON value, the same for every problem).
- **Narrow screens** (under 900 px) stack the panels in one scrolling column, as LeetCode does: the problem, then
  the design panel, then the console (checked against a saved LeetCode page, 2026-12-17). Each panel keeps its own tab
  bar, the design panel and the console can be resized by a corner handle (not on phones, below), and Run and Submit stay in the top bar.
- **Phones** (768 px and under) give the canvas the screen. The drawing is about 70% of the viewport high (at least
  420 px). The components list becomes a **Parts** button in the toolbar that opens a bottom sheet (adding a part closes
  it). The toolbar is one row that scrolls sideways. The part card opens as a bottom sheet of at most half the screen,
  its body scrolling, with a close button. The drawing takes no touch scrolling (`touch-action: none`): a tap selects,
  a drag moves a part or pans, two fingers orbit and zoom, in both views. The page stays one column with no sideways scroll.
- **The card never hides the selection** (all widths): when a part is selected, the view pans just enough to move the
  part, connect handle included, out from under the card (right column on a desktop, bottom sheet on a phone). The pan
  waits for the pointer to be released, so a drag in progress is not disturbed.
- **Folded to icons**, the parts list has no + button, so the icon itself adds the part on click or Enter / Space and
  carries the label "Add <name> to the canvas".

### 4.2 Top bar

| Left | Middle | Right |
|---|---|---|
| Logo (home), **☰ list name** (the button shows the name of the list the reader came from, "All problems" by default, and opens the drawer of every problem with ticks and difficulty, as built), **‹ ›** (previous / next from `nav`), **⤮** (a random unsolved problem) | **▶ Run**, **⇪ Submit** in green (Submit needs sign-in; signed out, it opens sign-in and keeps the work), **My notes** (one private note on the whole problem, open question 7; not the per-part descriptions of §6.1, which the files half stores as `notes`) | **Layout** (reset the panels), **Settings** (§8), **Timer** (off by default; a stopwatch when on), **Streak** (from `/me/stats`), account, or **Log in** when signed out |

LeetCode's middle group, checked on 2026-12-17 against the owner's screenshot of the desktop page, is Debug, Run,
Submit, Notes and AI. We leave out **Debug**, because our Run already shows each request's path through the parts
(§7.2), and **AI**, because a helper that writes the design would give the answer away (owner, 13 Dec: no solutions
or hints). LeetCode's Premium button has no counterpart.

Shortcuts: **Ctrl/Cmd + '** runs, **Ctrl/Cmd + Enter** submits, **Ctrl/Cmd + S** saves now (and shows "Saved").
They are listed in Settings.

### 4.3 Left panel: the problem

- **Tabs:** Description | **Solution** | Answer | Result | Submissions (the Result tab shows what a Submit does, §7.3). LeetCode's Editorial and
  Hints are left out. The owner's 13 Dec "no solutions" was changed by the Solution tab below (owners, 19 Dec). Answer is the written answer, which already exists.
  At the right end of the tab bar, as on LeetCode, are **full size** (the panel fills the page until pressed again)
  and **collapse** (the panel folds to a thin strip at the edge; §4.1).
- **Description**, top to bottom:
  - the title with its number, and on the right **Accepted** (from the submissions, `JUDGE.md` §9.2) or the
    reader's own Solved / Attempted mark;
  - chips: difficulty, topics, "Read first";
  - the **Goals** rail (K6, `problem/goals.js` and `Goals.jsx`), above the brief and open by default: one row per goal the judge file sets (every function has a path, each
    distinct latency target, holding the stress test's headroom times the peak, and staying up when one part fails where the judge has a failure or chaos test), each ✓ met,
    ✗ not met with one plain reason and a link to the part or the result, or ○ "Run to check". The path row follows the live path checks; the others read the latest Run or
    Submit and go back to ○ on the same edits that clear the canvas overlay;
  - the brief, the requirements and the constraints;
  - the folded **Estimate** (K8, `problem/estimate.js`) under the Goals: each part's load at the problem's headroom traffic against its capacity ("App server: ~8,000 req/s of 1,000 → over"), from the core's own scale model (`buildScale` over the HLD profiles), recomputed on edit while open.
  - the **contract table** from `GET /problems/:slug/judge`: each function with its caller, traffic share and
    latency target. A function no service file defines yet is red, and it turns black as soon as one does (checked in
    the browser from the files, without a run). Its **Path** (K5), shown as a full-width line under each function row so the panel never scrolls sideways, re-checks the canvas on every edit by the judge core's design-only wiring rules
    (`problem/pathCheck.js`, the core's `hldProfiles` bundled as `judge-static.js`): ✓ with the route as names, or ✗ with one plain reason; hovering a row lights
    the route on the canvas, and pressing a ✗ selects the part where the path stops. Inline `**bold**`, `*em*` and `` `code` `` in the problem text are drawn as
    elements (`inlineMarks.js`), never as HTML;
  - at the bottom, one folding row each, closed by default and opened with ⌄ as on LeetCode: **Topics**, **Read
    first** (the articles) and **Similar problems** (`links`). LeetCode's Companies, Hints and Discussion rows have
    no counterpart (no hints, and comments are not planned).
- **Under the description:** the solve rate, the same way LeetCode shows "Accepted 25,258 / 74.9K, Acceptance Rate
  33.7%". This is open question 5.
- **Footer:** the Solved tick (the existing menu: Attempted / Solved / clear), Share (copies the link), and the save
  status.

#### 4.3.1 The Solution tab

`GET /problems/:slug/solution` (API-DESIGN 3.1.2) gives `{ canvas, files, writeup }`; the tab is `problem/SolutionTab.jsx` and its rules are `problem/solution.js`.

- **Who and when (options B + C).** Signed out: "Sign in to see the solution". Signed in, it is **locked** until the reader has **submitted this problem at least once**
  (read from `GET /me/problems/:slug/submissions`, the server's word, not this device's) **or** has had the problem **open for 20 minutes in total**. The time is counted per
  problem and per reader in `localStorage` (`tk:solution:open:<slug>`) by a timer of the page, only while the page is on screen, at most 15 s per 5 s tick (a sleeping laptop does
  not unlock it). `?early=1` on the page address skips the timer. The server only checks sign-in, so the locked view's **Show anyway** works after a warning dialog.
  While the submissions list is loading the tab says "Checking your submissions" instead of "locked".
- **Locked view:** why it is locked (both ways in, in words), about how long the timer has left, and Show anyway.
- **Unlocked view:** **Copy to Canvas** (and **Restore my design** once a copy has kept a snapshot); a read-only preview of the design from the Canvas tab's own 3D and 2D views (the toggle is the
  same switch and the same remembered choice; a drag that would move a part leaves it where it was; selecting a part names it and its file); each Python file in the editor with
  its syntax colours, read only; and a "Write-up coming" slot (`writeup` is `null` until the owners write them).
- **Copy to Canvas.** If the reader's design differs from the starting design (any part, group, arrow, file or note), a dialog asks first: "Replace your design with the solution? Your
  current design is kept as a snapshot you can restore." Then the canvas and the files are replaced **in one edit**: one history step, so one Ctrl+Z restores the old canvas **and** the old
  files (the history holds the canvas; `solution.js` links the copy's entry to the files on each side of it), and Ctrl+Shift+Z brings the solution back. The snapshot of the replaced design is kept in
  `localStorage` per problem and per reader (`tk:solution:snap:<slug>`); **Restore my design** puts it back by the same one-edit replacement, after asking, and can itself be undone. Autosave sees two ordinary
  edits. Start over clears the snapshot; signing out removes it with the reader's other local records.
- **The honest mark.** A copy sets `fromSolution` on the workspace (kept in the local record, so it survives a reload). It stays set until **Start over**; undo, editing the copy and Restore do not clear it.
  Submit sends it (`fromSolution`, always a boolean). An Accepted of such a design is stored as `solvedWithSolution` and shown as **Solved with solution**: in the status badge (instead of Accepted), in the
  Submissions list (words under the verdict) and in the Result tab (a note instead of the celebration). It is not a Solved tick, not a streak day and not a solved problem on the profile (API-DESIGN 3.1.2).
  Known limit: the flag lives on this device, so a copy made on one device and submitted from another is not marked.

### 4.4 Design panel: canvas and files

- **The problem kit (K1, `problem/kit.js`):** a problem opens with its callers on the canvas and nothing else: one Client per caller of the judge file's
  functions, each already set to that caller's role ("Customer app", "Courier app"), in a column on the left, with no arrows. The reader draws the rest. (D1
  also laid a wired load balancer, server, database and queue; the owner took it out on 2026-12-19, because a ready-made design answers the question for the
  reader.) It has no saved camera, and the page fits both views to it (quietly, the toolbar's Fit) when it is laid.
  It is laid only on a starting design (no parts, groups, arrows, files or notes), once per opened workspace and again after Start over, as an app move that
  is not saved or undoable until the reader's first real edit. The Solution tab treats a canvas that is still the kit (parts moved or not, the same arrows
  and no more) as the starting design.

- **Tabs like an editor's:** **Canvas** is always first and can't be closed. Each opened part file is a tab after it,
  with × to close, a dot when it has unsaved changes, and a red dot when it has a compile error.
- **Toolbar** (LeetCode's editor bar is the language on the left, then Note, Format `{ }` and Reset `↺` as icons on
  the right):
  - on the Canvas tab: the **3D | 2D** switch (§5.3) and a hint on the left; fit to screen, reset to the starting
    design and full size on the right;
  - on a file tab: "Python ▾" on the left (one language for now); Note, Format and Reset to template on the right;
  - the status line under the editor reads "Ln 1, Col 1 · Saved", as LeetCode's does.
- The **components sidebar** sits at the canvas's left (as built: search over `GET /components`, categories, the 34
  blocks and 153 cloud services). Each entry shows its part's 3D thumbnail (§5.2). It folds to a strip of icons.

### 4.5 Console

- **Testcase:** the visible scenarios as Case 1, Case 2, … chips. Each shows its title and steps in plain words
  (`call place_order(…) as o1`, `expect {status: "paid"}`, `fault restart_services`), with a **Steps | JSON** switch
  (LeetCode's examples have the same kind of switch, "Original | C++"). The footer reads "Case 1 of 3".
  LeetCode lets readers add their own cases (up to 8). Ours are read-only for now, since a scenario needs expected
  results. Writing your own is listed under later work (§12).
- **Test Result:** the last Run (§7.2). It opens by itself when a Run finishes, on the first failed case.
- Before any run, Test Result says "Run your design to see results here."

## 5. The canvas: tech.katta.cc's 3D parts, and 2D

### 5.1 One design, two views

The canvas document is format 1 (API-DESIGN §3.3.1): every part has a 3D position `pos` [x, y, z].
- **3D** draws it in perspective and orbits around it.
- **2D** looks straight down. Dragging there changes x and z and keeps y.

Switching never changes the document, so the same design saves the same way from either view.

### 5.2 The parts

The models are ported from tech-katta-web `frontend/site3d/scripts/world.js`, with their colours from `palette.js`
and their quality levels from `quality.js`. That means the same rounded matte models, one bright colour per kind,
amber indicator lights, a soft shadow on a light floor, and the same status looks (a coral glow when a part fails,
amber when busy, a green halo when healthy).

| Component role (API-DESIGN §3.3.3) | 3D model (`world.js` kind) | Colour |
|---|---|---|
| `source` client | laptop | mist |
| `edge-cache` (CDN) | globe | rose |
| `proxy` (load balancer, API gateway) | hexagon (`lb`) | lilac |
| `compute`: server, realtime gateway, workflow | server block with lights | sky |
| `compute`: worker, function | octagon (`consumer`) | lime |
| `source` scheduler | server block | sky |
| `cache` | low block with a bolt | peach |
| `store` (every database) | stacked discs (`db`, two discs when it has replicas) | mint |
| `queue` | row of slabs | lemon |
| `fanout` (event stream, pub/sub) | partition logs (`kafka`, one log per partition) | lemon |
| `sink` external service, `data-pipeline`, anything else | small block | lilac |

A cloud service draws as its block (AWS ElastiCache draws as a cache), with the service's name on its label.

- **Labels** are HTML pills over the canvas (crisp at any zoom), as on tech.katta.cc: the part's label, else for a Client
  whose role is chosen the role's title (K1, `titleOf`'s `roles`), else the component's title; the 2D boxes use the same name. Two copies of one service show as two models with one label "order_service ×2". A long name wraps to at most two lines inside its 2D box and ends in an ellipsis beyond that (`canvas/textFit.js`), and a 3D pill caps its width the same way; the full name is the tooltip and the accessible name.
- **Thumbnails** for the sidebar are rendered once per kind from the same models and cached, as
  tech-katta-web's `lab/thumb.jsx` does.

### 5.3 The 3D | 2D switch

- **One choice per reader,** kept in `localStorage`, under the same keys tech.katta.cc uses (`tk-view-2d`, with
  `tk-design-view` written alongside), so the code that reads it can be shared. It is not saved in the canvas document.
- **3D by default** (owner, 2026-11-29: 3D is the default everywhere).
- **2D is used** when the browser has no WebGL, when the 3D context is lost (a phone short of graphics memory), or
  when the reader asked for less motion and hasn't picked 3D. The switch then says why.
- **2D** is the existing SVG editor, restyled: flat cards in the same colours as the 3D parts, the same labels and
  arrows.

### 5.4 What a reader can do, in both views

- **Drag** a component from the sidebar onto the floor, or press the **+** on its row (keyboard and touch, which can't drag): the part lands on the free spot nearest where the camera looks.
- **Move** a part by dragging it. **Connect** two parts Miro-style, the same in 2D and 3D: four handles (N, E, S, W)
  appear on the hovered and the selected part (on touch, the selected part), each a small dot with a hit area of at
  least 24 px (44 px on touch) at any zoom; in 3D they are a screen-space overlay, not meshes. **Drag** from one: a
  dashed arrow follows the pointer and the part within 24 px of it is highlighted (the nearest wins) and takes the
  arrow's end; release over it to connect, on empty floor to cancel. Or **click** a handle, then click a part; Esc, a
  second click on the same handle or a click on empty floor cancels (a right-drag still orbits and keeps it waiting). The
  read-only Solution preview draws no handles. The Connect tool and the keyboard still connect too. The rule (handle positions,
  magnetic target) is `canvas/connect.js`; the overlay is `problem/ConnectHandles.jsx`.
- **Drop on an arrow** (D2): a part dropped on an arrow A → B (or added with **+** while the arrow is selected) goes in the middle when its role fits there
  (a load balancer between a client and a server, a queue between a server and a worker); the arrow under the pointer is highlighted while dragging. Never a
  client or a database in the middle. Where the judge needs the server to keep its arrow, the part goes beside it: a cache is wired cache-aside (server → cache
  and server → database), and a queue on server → database or an outside service comes with a background worker. One undo step.
- **Auto-wire** (D3): a part added off any arrow is connected to the part it belongs next to, only when that is unambiguous: another server like the one there
  (same load balancer, same calls), a database or cache from the server(s), a worker from the one queue. A note names the arrows, with an **Undo** that removes
  them and keeps the part. Both follow the reader's "Connect new parts for me" (§8). The rules are `canvas/assist.js`.
- **One-click patterns** (D5): the part card and an arrow's card offer **Add a cache** (on a database or a server → database arrow), **Add a copy** (a server or
  worker with the same arrows; a database gets one more read replica where its block has them, else a copy) and **Add a queue** (on a server → database or outside
  service arrow: a queue and a worker). Each is one undo step, and a test runs every pattern through the real judge so none turns a sound design into a Design Error.
- **Group** parts in a region, zone or network box.
- **Click** a part to select it, which opens its part card (§6.1). **Delete** removes the selection.
- **Pan** by dragging the floor; **zoom** with the wheel or a pinch. In 3D, **orbit** with right-drag or two fingers.
- **Undo / Redo** with Ctrl/Cmd + Z and Shift + Z: a history of document edits (new), at most 100 steps, kept in
  memory for the visit.
- The camera is saved in the document's `view` (as built), so the design opens where it was left.

### 5.5 Overlays

- **Code left tags** show only with the reader's "Code each part" setting on (K3, §8); off by default, the page is design-first.
- **Run results on the canvas:** after a Run, the part that failed glows coral and its arrows show the call that
  failed. The overlay clears on the next edit, as the simulator overlay does today.
- **Missing arrow:** after a Run with a Wiring Error, the arrow that is not there is drawn as a dashed coral line, in 2D and in 3D (`world.js`'s overlay, apart
  from the design's own arrows). It clears on the next edit.
- **Traffic view** (step 3 of the judge): a "Traffic" toggle in the canvas toolbar. Requests flow along the arrows as moving dots (`world.js`'s path and dot
  drawing in 3D, SVG motion in 2D), and each part shows its load colour: under 70 % green, 70 to 100 % amber, over 100 % coral. The button is disabled with the
  tooltip "Run first" until the last Run has scale results, and again after an edit clears them. Under reduced motion the load colours stay and the dots are not drawn.
  The old `POST /simulate` overlay and its client call are gone.

## 6. Parts, files and descriptions

### 6.1 The part card

Selecting a part opens a small card at the canvas's top right, so it never covers the middle of the design.
- The card has three tabs:
  - **Description:** the free-text box (`JUDGE.md` §9.1), at most 2 KB, never judged.
  - **Settings:** the block's `props`, as built. On a page whose judge file sets `traffic`, a Client leaves out "Requests per second" and "Share of
    reads" (D4, `kit.js` `cardProps`): the judge takes the load from `traffic.peakRps` and never reads them; the label, role and parent group stay.
  - **Code:** opens the part's file as a design-panel tab.
- The card's title is the part's label, then its file name ("Server ×2 · order_service.py").
- Parts that never have code (clients, proxies, CDNs, external services) show Description and Settings only. An
  external service shows its read-only mock documentation (`externals[].doc`) instead of Code.

### 6.2 Files

- **Made from the template on first open** of the Code tab (`JUDGE.md` §2), from the judge file's `templates`. The
  name is suggested from the part's label (`Order service` → `order_service.py`) and can be changed in the card.
- **Compute parts may share a file:** the card's "File:" field lists the existing service files. Two copies of one
  service point at one file.
- **Limits checked before saving,** the same as the server (`JUDGE.md` §9.1):
  - names `^[a-z][a-z0-9_]{0,40}\.py$`;
  - 40 files, 20 KB each and 200 KB in all;
  - no control characters except tab, newline and carriage return (stripped on paste, with a note).
- **A part's description and file** both live in the files half (`notes` and `files`), saved together.

### 6.3 The editor

CodeMirror 6, with:
- Python syntax colours, and completion for the `katta` SDK and the problem's `contract` types. The names come from
  the judge file, so completion also suggests the names of other parts' files (`db("orders_db")`).
- Live checks without running:
  - parse errors (from a small Python tokenizer in the browser, or from Pyodide once it has loaded);
  - calls to a part with no arrow from this part, underlined as a wiring warning, using the judge core's static
    wiring check, with step 2's rules (`JUDGE.md` §8.5): `external(name)` needs an arrow to any external service
    (`sink`) part, a part calling its own file needs none, and parts sharing a file share their arrows.
- Search, matching brackets, auto-indent of 4 spaces, Format (whitespace only: indentation and trailing spaces), and
  "Ln, Col" in the status line.
- Jumping to a file and line from any result: the tab opens and the line is highlighted.
- **Monaco on the LLD screen (laptops).** The LLD screen's editor is Monaco (`monaco-editor` 0.58.0, MIT, the editor inside VS Code; the site never uses the VS Code name or logo):
  `problem/MonacoEditor.jsx`, same props as `Editor.jsx`. Phones, Vim (a CodeMirror package) and every other editor (Solution tab, "Code each part") stay CodeMirror (`pickEditor`
  in `monacoBits.js`). Its chunk loads only when a laptop opens the LLD screen, and if it fails to load CodeMirror takes over with the text intact. `monacoCore.js` imports only the
  editor API, the Python colours and the needed features (find, suggest, brackets, hover, multi-cursor, comments, indent, folding), not the language services. The worker and font are
  files of our own site under the base path. Completion still has one rule set (`completions.js`), reached through `contextBefore`/`toSuggestions`. Ctrl/Cmd + Enter is unbound inside
  Monaco so Submit fires once; Ctrl + M lets Tab leave the editor.

### 6.4 The LLD screen (problems whose functions are endpoints)

A problem whose judge file gives every function an `http` block (method, path, status, errors) has a second screen. The HLD screen is the canvas, with Run, Submit and **Go for LLD**; the LLD screen is a file list and a code editor, with **Back to HLD**, Run and Submit for LLD. For these problems "Code each part" has no effect, the buttons go by screen, the Functions table reads **Endpoints**, and a part card's Code tab is **Open its file**. Every other problem is unchanged.

- Go for LLD (`problem/lld.js` `planFiles`) gives each part that takes code a file, and puts each endpoint ready and empty (decorator, signature, docstring) in the server the HLD judge pictured serving it (a port of `core/hld.js`, pinned by a test against the core). A file the reader edited is never rewritten: a new endpoint is offered with "Add it here". Files whose part is gone are listed under "Unused files" with their code kept.
- Submit for LLD names an endpoint with no body and sends nothing. The open screen is remembered per problem in `tk-screen:<slug>`. On a phone the file list is a dropdown over the editor. The editor stays behind `FilePane`'s one lazy boundary, for the Monaco swap.

### 6.4 The LLD screen (problems whose functions are endpoints)

A problem whose judge file gives every function an `http` block (method, path, status, errors) has a second screen. The HLD screen is the canvas, with Run, Submit and **Go for LLD**; the LLD screen is a file list and a code editor, with **Back to HLD**, Run and Submit for LLD. For these problems "Code each part" has no effect, the buttons go by screen, the Functions table reads **Endpoints**, and a part card's Code tab is **Open its file**. Every other problem is unchanged.

- Go for LLD (`problem/lld.js` `planFiles`) gives each part that takes code a file, and puts each endpoint ready and empty (decorator, signature, docstring) in the server the HLD judge pictured serving it (a port of `core/hld.js`, pinned by a test against the core). A file the reader edited is never rewritten: a new endpoint is offered with "Add it here". Files whose part is gone are listed under "Unused files" with their code kept.
- Submit for LLD names an endpoint with no body and sends nothing. The open screen is remembered per problem in `tk-screen:<slug>`. The editor stays behind `FilePane`'s one lazy boundary, for the Monaco swap.
- Layout (`LldLayout.jsx`, rules in `lldLayout.js`, stored in `tk-lld-layout`, apart from the HLD screen's `tk-layout`): a strip with **Files** and **Problem** (pressing the open one closes the sidebar), a sidebar of 15 rem (Problem about 24 rem; each view keeps its own width, resizable by mouse and arrow keys), then file tabs, a line with the file and "can call: ..." (read from the arrows by `wiring.js`'s rule), the editor, and a bottom panel (Testcase, Test Result, Errors; its tab row is always there, a Run opens it). Files is an accessible tree (`FileTree.jsx`); parts with no code are left out. The Problem view and the panel's panes are the page's own elements, made once in `ProblemPage` and shown in one place. The code screen stays mounted, hidden, while the design screen shows, so the open tab, cursor and text survive HLD and LLD. At 768 px and less the sidebar is a drawer and the panel a sheet.

## 7. Run, Submit and results

### 7.1 Run (in the browser)

1. **Load once per page:** `GET /problems/:slug/judge` (the contract, templates and visible tests, cached with ETag).
   On the first Run, the Python worker loads too (Pyodide and the judge core), with a progress line in the console
   ("Loading Python… 60%").
2. **Run** sends the canvas and the files to the worker, which runs the judge core on the **visible** tests only:
   compile, then wiring, then correctness (and, from judge step 3, the visible scale tests).
3. If any part is described but not coded, Run gives **Design Checked** instead (`JUDGE.md` §8.5): the canvas-only
   check, labelled "Design checked, logic not judged", with the parts still to code.
4. The result goes to the console (§7.2) and to the canvas (§5.5).

**HLD and LLD buttons:** the bar's buttons read **Run for HLD** and **Submit for HLD** (a short "Run HLD" on a narrow desktop bar; the full name is
the accessible one) and send `phase: 'hld'`. While **Code each part** is on they read "for LLD" and send `'lld'`; that setting is the only way to write code for now.
An HLD Run judges the design with no Python host, as soon as the component list is ready, so it never downloads Python; a worker loads Python only for an LLD Run,
or as the kept spare while Code each part is on. A failed Python download cannot break an HLD Run. A design with callers only is a Design Error naming the missing server.

**Limits:** the same counted limits as the server, so the same verdict. The 30 s backstop ends the worker:
"cut off by the time limit".

**Built (F4):** the judge core and Pyodide run in the same Web Worker, so the harness's calls into Python are plain function
calls (`core/pyinit.js` `createInProcessHost`, `JUDGE.md` §6.2). The page therefore needs no `SharedArrayBuffer`, no
`Cross-Origin-Opener-Policy` and no `Cross-Origin-Embedder-Policy`, and Google's sign-in popup is untouched. Each Run gets a
fresh worker, which the page ends afterwards; one loaded spare is started after a Run so the next one doesn't wait.
Pyodide is served from our own origin (`public/pyodide/`, copied from the pinned npm package by `dev/judge-bundle.mjs`).
The judge core and the components lookup (`GET /components` doesn't carry the capacity model) are bundled by the same
script from the API checkout at `.api-ref`; `npm run dev`, `build` and `build:renovate` fail when it is missing.

The console's **Try it** bar (K7, `problem/whatIf.js`) makes the next Run a what-if: it sends a copy of the judge file with `traffic.peakRps` scaled (1x / 2x / 5x) and, for a part picked under "Fail a part", one chaos test that kills it at the peak like the generic part-dies test; the result shows in the usual places labelled "What-if: 2x peak, orders_db failed" and never counts as a Submit.

### 7.2 What Test Result shows

- **The verdict** in large type, coloured:
  - Accepted: green.
  - Wrong Answer, Runtime Error, Time Limit Exceeded, Memory Limit Exceeded, Compile Error, Wiring Error: red.
  - Doesn't Scale, Not Fault Tolerant: amber.
  - Judge Timeout, Judge Error: grey.
  - Design Checked (Run only, while a part is described but not coded): blue, with the parts still to code.
- **The stages** as a row: Compile ✓ · Wiring ✓ · Correctness ✗ · Scale ·.
- **For a failed visible test:**
  - the case, the step and its call;
  - **Output** against **Expected**, side by side, with the differing fields highlighted;
  - the `log` output, at most 64 KB;
  - for a Runtime Error, the traceback of the reader's frames;
  - for a call that raised a `UserError` the test didn't expect, the judge's own wording ("place_order raised
    UserError("out_of_stock") instead of returning a result") rather than a field-by-field diff;
  - a link to the file and line.
- **Compile and Wiring errors** list every error, each linking to its file and line. A Wiring Error also highlights
  the two parts and the missing arrow on the canvas.
- **Scale** (judge step 3): Run shows exact figures (how busy each part is, each function's latency against its
  target, the stress score), labelled "Estimate: Submit also measures your code on hidden inputs". Submit shows the
  same figures in bands (§7.3).
- **Groups** (JUDGE.md 8.9): when a result has generic tests, the tests and scale figures sit under "Problem tests" and
  "Generic tests", read from `test.group` (no group means Problem). The same in the Result tab.
- **Sub-tabs** (shown only when they have something): **Metrics** draws, for each visible chaos test, busy per part,
  latency per function against its target, queue depth and error rate over 60 s as hand-written SVG small multiples,
  with the events shaded and named, a hover and arrow-key readout, legend chips in the parts' canvas colours and a
  table of the values. A Run draws exact lines (an estimate); a Submit draws banded bars only; a hidden test is a
  title. **Trace** shows, for each visible correctness test, every step with the requests it caused, the route through
  the parts and each operation (call, read by key, index or scan, write, cache hit or miss, publish, outside call). The
  core does not return traces, so the Run worker records them (`src/judge/traces.js`) and adds `result.traces`; a Submit
  never has them.
- **Hints** (judge step 3) under the verdict, folded.
- **Plain names (K2, `problem/names.js`):** every text of a result (the verdict message, errors, hints, failure messages, the parts still to code) is shown with
  part ids replaced by the part's canvas name and caller ids by the caller's title, at display time; the judge is unchanged. An error about exactly one part
  is itself a button that selects that part.
- **The goal (K4, `goalOf` in `result.js`):** under a failed design verdict, one line names the requirement it breaks: the path rule for a Design Error, "hold
  2x the peak" for Doesn't Scale, "keep working when one part fails" for Not Fault Tolerant.
- **Parts still to code** of a design result are listed only with "Code each part" on (K3).

### 7.3 Submit (on the server)

Submit needs judge step 4: `POST /me/problems/:slug/submissions`, then polling once a second. It sends the same `phase` as Run.

**HLD done:** a Design Accepted (or an Accepted) sets the problem's HLD time (`hldAccepted` in the progress reads). The problem page's title and the problems list show an
"HLD done" mark beside the status, appearing at once after the submit with no reload. Solved keeps its meaning and counts; once the problem is Accepted only Solved shows.
A passed design's result says "The design passed. HLD is done." and lists no code to write.

- **Signed out**, the bar under the editor reads "Sign in to submit. Run works without an account", in the same
  place where LeetCode says "You need to log in / sign up to run or submit". On LeetCode both need an account. Ours
  lets readers Run signed out, because Run happens in the browser.
- **Pressing Submit:**
  - The page saves first, so the stored files are what was judged.
  - It sends `{ canvas, files, clientId }`. The `clientId` is new for each press, so a retried request is the same
    submission.
  - While waiting, it shows "Queued" and then "Running" in the Result tab.
- **When it's done**, the left panel opens the **Result** tab:
  - the verdict, in large type;
  - visible tests: passed / total;
  - hidden tests: "all passed", only the first failed title (`JUDGE.md` §7.2: no inputs, logs, lines or counts), or
    "not run" when a visible test already failed (`hiddenPassed` is false then, so the page reads it with the visible
    result and never shows "hidden failed" for tests that never ran);
  - the scale score in bands, and the first part to break (judge step 3): how busy as under 70 %, 70-100 % or over
    100 %, latency as within or over target, and the stress score as the largest of 1, 1.5, 2, 3, 5, 10, 20, 50 and
    100 x the peak the design holds;
  - the hints.
- **Errors, said plainly:**
  - `429`: "10 submissions a minute and 100 a day; try again in N s".
  - `503 judge_busy`: "The judge is busy; try again in a minute".
  - One pending at a time: Submit is disabled while one runs.
- **The first Accepted:** a short celebration, and the problem shows Accepted everywhere.

### 7.4 Submissions tab

- **The reader's last 50 submissions:** verdict (coloured) with "HLD" or "LLD" beside it when the row has a phase, visible passed / total, hidden passed, the score band, and
  when.
- **Opening one** shows its canvas and files read-only, with "Restore this version" (which saves it as the current
  work, after asking).

## 8. Theme, settings and accessibility

- **The look is tech.katta.cc's:**
  - its type (Instrument Sans, Source Serif 4 for long text, Geist Mono for code) and its page colours;
  - the six part colours;
  - light and dark themes, **dark by default** as on tech.katta.cc and LeetCode, or following the system if the
    reader picks that (`tk-theme`, §3.2).
- **Settings:**
  - theme;
  - editor font size;
  - editor keys (default or Vim);
  - the timer on or off;
  - 3D quality (auto, or one of tech.katta.cc's levels);
  - **Code each part** (K3), off by default: off, the judge checks the design alone and no part carries a "Code left" tag or a to-code list; on brings both back;
  - **Connect new parts for me** (D2, D3), on by default: a part dropped on an arrow goes in its middle and one dropped elsewhere is wired to its neighbour; off, every arrow is drawn by hand;
  - the shortcut list.
  
  They're kept in `localStorage` (`tk-settings`).
- **Accessibility:**
  - every control is a real button, link or input, and is reachable by keyboard;
  - the canvas has a keyboard mode: Tab through the parts, arrow keys move the selected one, and Enter opens its
    card;
  - the 3D canvas has a text alternative listing the parts and arrows;
  - verdict colours always come with words;
  - reduced motion stops the camera drift and the flowing dots.

## 9. Saving and sync

The workspace has **three halves** now: canvas, answer and files (`JUDGE.md` §9.1). Each half saves on its own with
the existing rules in `autosave.js`:
- 2 s after edits stop, and never more than 10 s of unsaved work;
- unchanged content is never sent;
- a 409 stops and asks.

New for files:

- **The files half** is `PUT /me/problems/:slug/workspace/files` with `{ files: { language, files, notes }, version }`.
  It sends the whole `notes` map, but only for parts on the current canvas.
- **Leaving the page:** one keepalive request, in this order: the canvas if it changed, else the answer, else the files
  if they changed and fit in 63 KB. Everything is in `localStorage` first.
- **A 409** names the half that differs and shows when each copy was saved. For files, it also lists which files
  differ. Code is never overwritten without asking.
- **Start over** clears all three halves, after asking.
- **Signed out:** the three halves live in `localStorage` per problem. After sign-in, `POST /me/sync` carries progress
  as today, and then each problem's files go up one problem at a time (`JUDGE.md` §9.1). Where the server's files
  differ, the reader is asked which to keep.

## 10. Performance

- **First view under 150 KB of JavaScript (gzipped):** the page frame, the problem text and the 2D canvas.
- **Loaded later, each in its own chunk:**
  - the 3D engine and models (about 160 KB), when the canvas first shows in 3D;
  - the editor (about 120 KB), when a file first opens;
  - Pyodide and the judge core, on the first Run. Pyodide is large (about 10 MB). It is cached by the browser
    after the first time, and the console shows its progress.
- **3D quality:** the same four levels as tech.katta.cc. A device that can't hold about 45 frames a second steps
  down by itself.
- **Requests:** the problem page makes the calls the README lists, plus `GET /problems/:slug/judge` (cached), plus
  the files half with the workspace read.

## 11. Testing

- **Unit (`node --test`, no browser):**
  - the layout state (divider limits, what is remembered);
  - the view choice (3D | 2D rules and fallbacks);
  - file names and limits;
  - the three-half autosave and keepalive order;
  - the result formatting, including that nothing from a hidden test is shown.
- **Contract (the real API at `.api-ref`, through `api.js` only):**
  - the judge route;
  - the files half (save, 409, Start over, limits);
  - submissions (when judge step 4 lands);
  - the solution route (401 signed out, the design signed in, 404 unknown) and that what Copy to Canvas stores is accepted by the workspace routes as it is.
- **Same verdict in the browser as on the server:** for the problems' reference and wrong designs (`JUDGE.md` §8.4),
  Run in a real browser (Playwright) must give exactly the server's visible-test results. CI fails otherwise.
- **Browser checks (Playwright, at 1440 × 900 and a phone):**
  - drag, fold and full-size the panels;
  - 3D | 2D, and the fallback with WebGL off;
  - place, connect and select parts, and open a file;
  - type code, Run, jump to a line, Submit;
  - reload, and a two-tab conflict;
  - the Solution tab (done 19 Dec at 1280 × 860 and an iPhone 13, with the harness and a judge runner): locked and why, Show anyway and its warning, the unlock by a past submission, by the 20-minute timer
    and by `?early=1`, the 3D and 2D preview, read-only code, Copy to Canvas on the starting design and on a design of one's own (the dialog, the snapshot, one Ctrl+Z and Ctrl+Shift+Z for canvas and files,
    Restore my design), Submit of a copied design (Solved with solution in the Result tab, the list and the badge; no streak and no solved problem on the profile) and Start over clearing the mark.

## 12. Open questions for the owner

1. **Cross-origin isolation and Google sign-in.** *Settled by F4: not needed (§7.1), so nothing to choose.* The text below
   is the question as it was asked, for the record. Run needs the page isolated (§7.1). If Google's popup sign-in
   breaks under it, there are two choices:
   - **Recommended:** sign in on a small separate page without the headers, which then returns to the problem.
   - Run Python without `SharedArrayBuffer`, which is slower and needs a second judge path.
2. **Where Pyodide is served from.** *Done in F4: our own origin.* Recommended: from our own origin (about 10 MB of static files on the same
   Worker), so the site works without a third-party CDN and the version always matches the server's. The other
   choice is jsDelivr, which is simpler to set up.
3. **The timer:** off by default, as written? LeetCode shows it.
4. **Phones:** the stacked column (§4.1) makes the page usable for reading, drawing and small edits. Is that
   enough, or should a phone be read-only for code?
5. **Public solve counts.** LeetCode shows "Accepted 25,258 / 74.9K, Acceptance Rate 33.7%" under every problem. We
   could show the same from the submissions (how many readers got Accepted, out of how many tried). The other choice
   is to leave counts out until there are enough readers for them to mean something. Recommended: leave them out for
   now.
6. **Later: your own test cases**, as LeetCode's Testcase tab allows (up to 8). For us that would mean writing a
   scenario's steps and expected results. That fits after Submit works.
7. **My notes.** LeetCode keeps a private note per problem behind its Notes button. Ours would be plain text for the
   whole problem, separate from the per-part descriptions (the files half's `notes` map, §6.1), saved with the
   workspace (§9), which needs one more field in the API. Recommended: take it in F6, kept in the browser at first,
   and add the field when it's wanted on a second device. The other choice is to leave it out.

## 13. Order of work

Each step is one issue and one PR into `claude/basic-frontend`, built by one agent at a time, merged as soon as the
unit tests, the build and CI pass (owner, 2026-12-17: no review rounds in the prototype repos). Each merge deploys to
prototype.katta.cc/p/renovate.

| Step | What | Needs from the API |
|---|---|---|
| S1 | The shell and the look: tokens and fonts (§3.9), dark/light theme with no flash, header, sidebar, phone tab bar, footer, ⌘K search, the new routes and the `/articles` redirects | nothing new |
| S2 | Articles: the index by section (§3.5) and the article page (§3.6) with reading line, contents rail, lesson bar, Mark complete & next | nothing new |
| S3 | Problems list (§3.7) and the dashboard (§3.4) | nothing new |
| S4 | The 3D engine port (`world.js`, palette, quality watchdog, `view-pref`, lazy loading; §5) and the landing story (§3.3), with its 2D fallback and posters | nothing new |
| F1 | The problem page layout: three panels, dividers, fold and full size, remembered; the top bar with shortcuts; the left-panel tabs; the console shell; narrow screens | nothing new |
| F2 | The 3D canvas on the problem page: the role-to-model table, labels, thumbnails, the 3D \| 2D switch and its fallbacks, undo / redo, 2D restyled (uses S4's engine) | nothing new |
| F3 | The part card, files and descriptions: templates, the editor, file tabs, the files half with autosave, 409 and sign-in upload; the contract table | judge step 2 (merged) |
| F4 | Run in the browser: the Python worker, the judge core bundle, cross-origin isolation, Test Result, canvas overlays, the browser = server CI test | judge step 2 (and step 3 for scale) |
| F5 | Submit, the Result tab and the Submissions tab | judge step 4 |
| F6 | Settings, the timer, My notes, keyboard canvas mode, performance budgets checked in CI | nothing new |

S1 comes first because every other page sits in its shell. S4 comes before F2 so the canvas reuses one engine.
