# The site's design: look O, violet

The current design spec for tech.katta.cc. Read it before changing how any page looks or what it says.

**Decisions behind it** (all by the owners, 2026-12-04; see `05-DECISIONS.md` in the `context` repo):

- **The look (issue #14, PR #15):** look **O** from the owners' design canvas. It is a clean marketing layout
  recoloured violet, built from scratch in this repo: no template was bought and nothing was copied. It replaces:
  - the dark pastel 3D landing ([landing.md](landing.md), kept for history)
  - the orange practice-terminal landing (look G)
- **The audience:** senior and staff software engineers, the readers of internals.build and fanout.sh. The copy talks
  about systems under load, trade-offs and design reviews.
- **What is offered (issue #18, PR #19):**
  - **Software Engineering Foundations** is live and starts with Linux commands. The Git lessons are unpublished until
    Git is offered (`tech-katta-api` #43).
  - **System Design** is "Coming soon".
- **No sign-in for now (issue #18).** Progress stays in the reader's browser and is shown on a dashboard.

## 1. The system

Every value below is a token or class in `src/styles/global.css`.

### Colour

- **Light only.** There is no dark mode and no theme toggle.

| Token                              | Value                           | Use                                                                      |
| ---------------------------------- | ------------------------------- | ------------------------------------------------------------------------ |
| `--bg`, `--wash`, `--sunk`         | `#FFFFFF`, `#F8FAFC`, `#F1F5F9` | Page, alternate panels (module headers), fills (chips, empty states)     |
| `--ink`                            | `#0F172A`                       | Headings, primary buttons, the dark pricing band                         |
| `--text`, `--muted`, `--faint`     | `#334155`, `#475569`, `#64748B` | Body, secondary text, labels and meta                                    |
| `--line`, `--line-strong`          | `#E2E8F0`, `#CBD5E1`            | Hairline borders, stronger borders and empty rings                       |
| `--signal`                         | `#7C3AED`                       | The one accent: violet bands, highlighted words, progress, "next", ticks |
| `--signal-strong`, `--signal-soft` | `#6D28D9`, `#C4B5FD`            | Hover on violet; the hand-drawn underline                                |
| `--signal-tint`, `--on-signal`     | `#F3EEFF`, `#EDE9FE`            | Violet-tinted rows and hovers; secondary text on violet                  |
| `--term-*`, `--ok`, `--error`      | (see the file)                  | Code cards; status                                                       |

### Type

All fonts are self-hosted with `@fontsource-variable`.

- **Lexend** for headings: weight 500, letter-spacing −0.03em, line-height 1.1. The hero h1 is
  `clamp(42px, 6.4vw, 76px)`.
- **Inter** for text: 16–18px body, with lesson prose at 18px / 1.7.
- **Geist Mono** for labels, lesson numbers, minutes and code.

### Shapes and buttons

- **Pill buttons** (radius 999px), at least 44px tall; 50px for `.btn-lg`.
  - `.btn-primary`: slate fill.
  - `.btn-accent`: violet fill. Used for the header's "Start lesson 1".
  - `.btn-light`: white, used on violet bands.
  - `.btn`: outline.
- **Cards** have a 16–24px radius, a 1px `--line` border, and a soft shadow only when they float (track cards, the
  lesson window, the dashboard panel).
- **Focus:** a 2px `--signal` outline. Under `prefers-reduced-motion`, transitions and animations are off.

### Marks

- **Logo:** three stacked rounded bars (slate base, violet middle, light-violet top), then "tech katta" in Lexend 600.
- **Highlight:** `.signal-mark` sets one phrase in violet over a hand-drawn light-violet underline. The underline is
  `public/underline.svg`, drawn by CSS.
- **Track drawings:** small one-colour line icons (`src/components/Glyph.astro`).

## 2. Shared shell (`src/layouts/Base.astro`)

- **Header** (sticky): the logo, then a nav (How it works, Tracks, Pricing), then:
  - the search button, which opens the ⌘K / Ctrl K palette
  - a **Dashboard** link
  - the violet **"Start lesson 1"** pill. For a returning reader it becomes "Continue: <lesson>"
    (`src/scripts/home.ts`). On the lesson already open, it stays "Start lesson 1".

  On phones (below 720px), the nav is hidden, the search button shows only its icon, and the pill says "Start".

- **Footer:** the logo, "Systems, explained by building.", and links to How it works, Tracks, Pricing, Search and
  Dashboard.
- **Two shells:**
  - `site`: home, course, search and 404. The header and the page.
  - `app`: lesson pages and the dashboard. It adds a sidebar, which becomes a drawer below 1024px: the course
    navigation on a lesson (with a reading progress bar under the header), the dashboard's menu on the dashboard.
- **No sign-in anywhere.** There is no account link, sign-in button or "save your progress" card.

## 3. Landing (`src/pages/index.astro`), top to bottom

1. **Hero**, centred:
   - the h1 "Systems, explained _by building_", with the phrase in `.signal-mark`
   - the lede: short, hands-on lessons on how real servers and systems work, from the Linux shell to designing for
     scale
   - the buttons "Start lesson 1, free" (slate) and "See how a lesson works" (outline, which goes to `#how`)
   - the line "Live today: Linux commands for real servers", with a row of topics: The shell, Pipes, Permissions,
     Processes, Services, Shell scripts
2. **How a lesson works** (`#how`, `src/components/landing/HowItWorks.astro`): a violet band with a soft glow.
   - **Heading:** "Everything you need to reason like a senior engineer."
   - **Lede:** System Design, the track being written now, teaches each idea four ways.
   - **Tabs:** four of them, which switch a browser-window panel labelled "Example · System Design · Queues":
     - **Read the idea:** a short text on why queues explode near 100% busy.
     - **Change the model:** a traffic slider (4–39 requests a second, against a server that handles 40). Moving it
       redraws 20 bars and Busy / Waiting / Time in queue from an M/M/1 model (`src/lib/queue.ts`, tested; drawn by
       `src/scripts/how.ts`). The page is built with the starting state, 30 requests a second, so the numbers are
       right before JavaScript runs. The script redraws on load in case the browser restored the slider.
     - **Make the call:** "Checkout slows to 4 seconds on sale day. What do you do first?" There are three choices.
       "Put payments behind a queue" is right, and the explanation appears when it is picked.
     - **Prove it:** a checkpoint ("How busy is it at 36 requests a second?"), with 90% marked correct.
   - **Tab behaviour:** the tabs follow the WAI-ARIA tabs pattern: arrow keys, Home and End, roving tabindex. Without
     JavaScript, only the first panel shows.
3. **"Learn it properly, and keep it."** Three points:
   - **Paths:** tracks in the order engineers need them.
   - **Progress:** "Your dashboard keeps what you finished on this device, with no account to create."
   - **Search:** ⌘K / Ctrl K finds the exact lesson.
4. **Tracks** (`#courses`): "Start with Linux. Then design systems."
   - The line under it gives the live lesson count from the API, then says that System Design opens next.
   - Each track in `src/lib/library.ts` is a `TrackCard`: a live one is linked with "Live · N lessons"; the rest say
     "Coming soon".
5. **Call to action**, a violet band: "Start your first lesson today", with lesson 1's reading time and "No sign-up
   needed".
6. **Pricing** (`#pricing`, `src/components/landing/Pricing.astro`): a dark band headed "Simple pricing, for every
   engineer."
   - **Beta**, free now: every live lesson, search across the library, a dashboard of your progress.
   - **Pro**, ₹399 a month and marked **Coming soon**, because there is no checkout: every track as it opens,
     interactive models and checkpoints, cancel any time.
7. **FAQ** in three columns (`src/components/Faq.astro`):
   - Is it free?
   - What will Pro cost?
   - Who is it for?
   - Where is my progress saved?
   - What is live today?
   - Does it work on a phone?

   "What is live today?" is written from the library, so it stays true when a track opens.

## 4. Course page (`src/pages/courses/[course].astro`)

- **Top:** a breadcrumb, then the course title and summary, the counts (modules · lessons · total time), and "Start
  lesson 1".
- **Continue:** "Start lesson 1" becomes "Continue: <next lesson>" once something is done, or "Continue: <last lesson
  opened>" before that.
- **Progress:** a violet bar with "N of M done".
- **Modules** are rounded cards with a washed header ("01 · Linux commands"). Each lesson is a row: number, title and
  minutes, plus "Done" (a tick) or "Up next".

## 5. Lesson page (`src/pages/courses/[course]/lessons/[lesson].astro`)

- **Top:**
  - a breadcrumb and a Lessons button (phones)
  - the title and meta
  - the "In this lesson" box
  - "On this page": a rail from 1320px wide, a fold-out box below that
- **The text:**
  - prose at 18px
  - code on dark cards with a copy button
  - callouts in violet tint
- **At the end:**
  - **Mark as done:** it toggles to "Done ✓ · Undo", and the course navigation gets a tick.
  - **Previous and next:** "next" is a violet card.
  - **Feedback:** "Yes, helpful", "Something was unclear" or "Report a mistake". The last two ask for an optional note
    first.
- **What opening a lesson records:** the lesson as started, the last lesson read, and today as an active day.

## 6. Dashboard (`src/pages/dashboard.astro`)

The behaviour, the numbers and the storage are described in the README (Dashboard; Progress, without sign-in). The
look:

- **Shell:** `app`, so it reads like the lesson pages: the site header, a sidebar on the left and the page beside it.
- **Sidebar** (`src/components/DashNav.astro`), with the course sidebar's measures (14px text, 40px rows, 8px
  corners, a `--wash` fill for the current row):
  - a head: "Dashboard" label, "Your learning", "Saved on this device"
  - the sections: Overview, Lessons, Activity, Coming next, each with a small line icon. The one in view has the
    wash, bold text and a violet icon.
  - **Tracks:** a live track has its violet icon, its title over a 4px violet bar, and "done/total" in mono. A
    coming-soon track is grey with a "Soon" chip.
  - **Shortcuts:** Search lessons (with ⌘K) and All tracks.
- **Top bar**, under the header, with a hairline under it and the header's frosted white. It stays in view from
  1024px. It holds the h1 "Your learning" (26–32px) over one line saying that progress is saved in this browser, on
  this device; then, on the right, today's date in mono and a 52px ring (violet arc on violet tint, the percent in
  mono inside). Below 1024px a "Menu" outline button opens the sidebar; on phones the button and the ring share the
  first row and the title takes the second, and the date is hidden.
- **Top row:**
  - **Continue card:** violet, with the band's glow. It holds a small label ("Start here", "Continue where you
    stopped" or "All done"), the lesson title in Lexend, "Lesson N · M min", and a white `.btn-light` button.
  - **Three stat tiles:** white, with 20px corners. Each has a big Lexend number over a label: lessons done, minutes
    read, day streak.
  - On wide screens (900px and up), the card takes about two thirds and the tiles stack beside it. On phones, the card
    comes first with the three tiles in a row under it.
- **Track panel:** a white card with a soft shadow.
  - **Header:** the track's violet icon, title and line, and a "Course page" button.
  - **Progress:** a violet bar on violet tint, with "N of M lessons done · X to go".
  - **Lessons:** each module has a washed header, then one row per lesson: the state, the number in violet mono, the
    title and the minutes. The state is an empty ring if not started, a violet dot if opened, and a violet tick if
    done. Done titles turn grey, and the next lesson's row is tinted violet.
- **From 1280px**, the track panel takes the main column, and recent activity and "Coming next" stack in a 340px
  column beside it. Below that they follow the panel.
- **Recent activity:** a bordered list of the last five lessons, each with "Finished" or "Opened" and "Today",
  "Yesterday" or a date. Until there is some, a dashed box says "Nothing yet."
- **Coming next:** a dashed card for each track not live yet, with its grey icon and a "Coming soon" chip.
- **Foot:** a note that clearing browser data clears progress, and "Clear my progress". The button takes two clicks
  and is hidden until there is something to clear.

## 7. Search and 404

- **Search** (`/search`): a search field with a slate "Search" button, then results with snippets. The palette on
  every page shows the same results in a dialog.
- **404:** "That page is not here.", with "Go to the home page" and "Search lessons".

## 8. Rules for copy

- Plain sentences, sentence case, short.
- **True today.** Pro and every track but Foundations say "Coming soon". The landing page's four-way lesson is
  presented as how System Design is being written, not as how Foundations lessons work today.
- No testimonials, customer logos or numbers we cannot show. Counts on the page (lessons, minutes) come from the API
  at build time.
- No mention of sign-in, accounts or syncing across devices while there is no sign-in.

## 9. Technical limits that shape the design

- **No inline scripts:** the CSP is `script-src 'self'`. Every script is bundled from `src/scripts/`. Inline styles
  are allowed, so the queue bars are given their heights in the HTML.
- **Static pages:** anything that depends on the reader is drawn in the browser, from `localStorage`. The HTML always
  makes sense on its own: lesson 1 as the start, and every lesson listed.
