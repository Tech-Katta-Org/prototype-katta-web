> **History only.** Superseded by [redesign.md](redesign.md) (issue #14, PR #15): the 3D landing page described here
> was switched off (PR #13) and its code removed (PR #15). Nothing in it describes the current site.

# The 3D landing page

Spec for issue #9. Owner decisions behind it (context repo, `05-DECISIONS.md`, 2026-12-03): the site is 3D like the
old system design site, but for the **whole library**; the audience is **software engineers at every level**; each
kind of part has **one pastel**, red only for failure. Ideas may come from the old site (`yashbhoomkar/tech-katta`);
**no code is copied from it**. Everything here is written fresh.

## 1. What the page must do

1. Say in one screen what Tech Katta is: short lessons on how real software works, from the shell to system design,
   for every level, readable on a phone.
2. **Show** it: the page's centre is one small 3D world that follows code from a laptop to production. Scrolling plays
   it. Each stretch of the world is a course, and every chapter links to real lessons.
3. Get the reader into lesson 1 (or back to where they left off) in one tap.
4. Stay fast and readable everywhere: the words never wait for the 3D, and phones without WebGL, readers who prefer
   reduced motion and readers without JavaScript get a still picture and the same words.

Copy rule (README, Design): plain sentences, sentence case, **no promises about features that are not built**. No
pricing, no quizzes, no simulator, no video in the copy until they exist. "System Design" is shown as _coming soon_.

## 2. Page outline (top to bottom)

`site` shell from `src/layouts/Base.astro` (top bar, footer) is kept as it is.

| #   | Section                  | Component                                          | Data                                                          |
| --- | ------------------------ | -------------------------------------------------- | ------------------------------------------------------------- |
| 1   | Hero                     | `LandingHero.astro` + `WorldStage.astro`           | counts from the API                                           |
| 2   | Scroll story, 4 chapters | `StoryChapter.astro` ×4 over the same `WorldStage` | chapter lesson links from the API                             |
| 3   | Courses                  | `CourseCards.astro`                                | `getReadableCourses`, `getCourse`, plus `coming_soon` courses |
| 4   | For every level          | `Levels.astro`                                     | static, links into lessons                                    |
| 5   | Inside a lesson          | `LessonAnatomy.astro`                              | static text, honest about what exists                         |
| 6   | Recently published       | existing block in `index.astro`, kept              | `getLatest(6)`                                                |
| 7   | Questions                | `Faq.astro` (native `<details>`)                   | static                                                        |
| 8   | Closing call to action   | `ClosingCta.astro`                                 | first lesson link                                             |

Small pieces used by several sections: `PartDot.astro` (the colour dot for a part named in text), `CountLabel`
styles (mono, uppercase, small: "01 / 04", "23 LESSONS"), `PartCard` (the glass card when a part is tapped, built in
the browser script, not an Astro component).

### 2.1 Hero

- **Left (words):** kicker in mono: `01 COURSE · 23 LESSONS · FREE TO READ` (counts from the API, padded).
  Headline (keep): _Learn how real software works, one part at a time._ Lede: _Short lessons on the tools and systems
  behind real software, from your first shell command to systems that serve millions. For every level, written to
  read on your phone._
- **Buttons:** primary _Start with lesson 1_ (becomes _Continue: <lesson>_ through the existing `data-home-continue`
  script), secondary _Browse courses →_ (`#courses`).
- **Explore hint** (a glass pill under the buttons, only when the 3D is running): a coral pulsing dot + _Tap any part
  to see what it does_ · ↓ _Scroll to play_. It hides after the first tap or after scrolling a quarter screen.
- **Right (stage):** the world builds itself once, part by part (each part rises out of the floor, about 120 ms apart,
  in path order). Then it idles: requests travel the paths as small dots; nothing else moves.
- **Phones (≤ 760 px):** words first, the stage below them at about 46 vh; the hint sits under the stage.

### 2.2 The world

One scene, built as data (§4), laid out left to right along the path code takes:

```
 [laptop]──[terminal]──[folder tree]      [commit graph: c1─c2─c3 (main) ╲ c4 (feature)]
     │                                              │ git push
     └──────────── ssh ────────────────────►  [server]──[app process]
                                                    │
                       later: [CDN]──[load balancer]──[servers ×3]──[cache]──[database]──[queue]──[workers]
```

- Stretch A, **Your machine**: laptop, terminal, a small folder tree (3–4 file tiles), a pipe of three process
  blocks (`cat │ grep │ wc`) with dots flowing through it.
- Stretch B, **History**: a commit graph: commits are small tiles on a track; `main` and `feature` are HTML tags;
  `HEAD` is a marker tag.
- Stretch C, **Ship it**: an SSH path from the laptop to a server; on the server an app process block.
- Stretch D, **Grow it** (_coming soon_): CDN, load balancer, three app servers, cache, database, queue, workers.

### 2.3 Scroll story (4 chapters)

Every chapter is a tall section in two phases, the way the old site worked (written fresh in `src/three/story.ts`):

1. **Play:** while the chapter's top travels from the bottom of the screen to the top, its scroll position blends the
   world from the previous chapter's state to this one: the camera travels, parts rise or sink, colours and halos
   blend, labels fade. The stage is centre and full strength; the old words have gone.
2. **Read:** the chapter pins; its words rise in over about 0.4 screen of scroll; the stage eases aside (to the right on
   wide screens, up and smaller on phones) and dims to about 45 % so the words are easy to read.

No timers: the scroll position is the animation, so scrolling back plays it backwards. One camera move per chapter
(dolly, orbit or crane), never a zoom in and out.

| Chapter | Counter                             | Title                           | Words (one or two sentences)                                                                             | State of the world                                                                                                                                           | Links (real slugs, course `foundations`)                                     |
| ------- | ----------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| 1       | `01 / 04` · Your machine            | _It starts with a command._     | _What the shell does with what you type, where files live, and how small programs pipe into each other._ | camera dollies onto stretch A; the pipe runs (`cat │ grep │ wc`), dots flow; terminal tag `$ cat app.log \| grep ERROR \| wc -l`                             | `the-shell`, `the-file-system`, `pipes-and-redirection`                      |
| 2       | `02 / 04` · History                 | _Every change, kept._           | _How Git stores snapshots, why branches are cheap, and how to undo almost anything._                     | orbit to stretch B; commits c1–c3 rise on `main`, `feature` branches off with c4, then merges (a merge commit rises)                                         | `how-git-thinks`, `branches-and-merging`, `undoing-things`                   |
| 3       | `03 / 04` · Ship it                 | _From your laptop to a server._ | _SSH in, pull your code, run it as a service and read its logs._                                         | crane over A→C; a dot travels the SSH path; the app process rises on the server and gets the green healthy halo; tag `systemctl status app · active`         | `networking-from-the-shell`, `services-and-logs`, `capstone-deploy-over-ssh` |
| 4       | `04 / 04` · Grow it · _coming soon_ | _Then the traffic comes._       | _System design: what you add when one server is not enough, and what breaks first._                      | the camera pulls back over the whole world; stretch D rises; the database turns amber (busy), then one server coral (failing) for a moment, then all healthy | course card _System Design · coming soon_, no lesson links                   |

A chapter counter and a thin vertical rail sit on the right edge on wide screens (current chapter bright, the rest
dim); phones show the counter only, in the chapter card.

Every chapter's words list its parts with a `PartDot` (the part's colour) the first time they are named, e.g.
"● terminal", "● server".

### 2.4 Tap a part

Click or tap any part: a glass card opens next to it (a bottom sheet on phones) with the part's name, one sentence on
what it does, and the lesson that teaches it (`Read: The shell →`). Esc, ×, a tap elsewhere or scrolling closes it.
Keyboard: the stage has a button list (visually hidden, revealed on focus) with one button per part, so the cards are
reachable without a pointer. Content lives in `src/scenes/landing.ts` (`PART_INFO`).

### 2.5 Courses (`#courses`)

Heading _Courses_, sub _Start anywhere. Each course stands on its own._ One card per course from the API (open
courses with lessons) plus the known coming-soon course (from `/v1/courses` with `status: coming_soon`, or a static
fallback "System Design" if the API does not list it yet). Card: mono number `01`, title, summary, mono counts
`01 MODULE · 23 LESSONS · 2 H 2 MIN` (fix the "01 modules" plural: `1 module`, `2 modules`), the course's stretch as a
small still SVG (no WebGL here), _Open course →_. Coming soon: dimmed, `COMING SOON` chip, not a link.

### 2.6 For every level

Three columns (one on phones), each a row of mono label + one line + two links into real lessons:

- `NEW TO IT` · _Start with the shell and Git._ → `the-shell`, `everyday-git`
- `WORKING ENGINEER` · _Run things on real servers._ → `processes`, `services-and-logs`
- `GOING DEEPER` · _Inside Git, and soon system design._ → `inside-dot-git`, `rebase-and-interactive-rebase`

### 2.7 Inside a lesson

Honest, short, no promises: a small mock of a lesson's anatomy drawn in HTML/CSS (not a screenshot): counter
`LESSON 05 OF 23`, title, `5 MIN`, a short paragraph, a code block, a callout, then _Mark as done_ and _Next →_.
Three captions beside it: _About five minutes each._ _Code you can copy and run._ _Sign in with Google to keep your
progress._ (All three exist today.)

### 2.8 Questions (`<details>`)

- _Is it free?_ All lessons are free to read while Tech Katta is in beta.
- _Do I need an account?_ No. Sign in with Google only if you want your progress kept across devices.
- _Who is it for?_ Engineers at every level: if you have never used a terminal, start at lesson 1; if you have, jump to
  the course or lesson you need.
- _Does it work on a phone?_ Yes. Every lesson is written to read on a phone; the 3D turns into a still picture on
  phones that cannot draw it.
- _What is coming next?_ System Design, with the same 3D pictures.

### 2.9 Closing call to action

One line _Start with one command._ and the primary button (same link as the hero). Footer as today.

## 3. Look

- Tokens only, from `src/styles/global.css`: `--bg --surface --raised --fg --muted --faint --line --part-* --ink-server
--signal --warn --ok --sans --mono`. Dark by default, light on the toggle; both must work.
- Headlines Instrument Sans, tight tracking; labels and counts Geist Mono, uppercase, small. Text is `--fg`; greys
  only where AA allows (4.5:1 for body, checked in both themes).
- **Coral is only "look here"**: add `--beacon: #ff4a3d` (both themes) for the hint dot and the tap ring. It is never
  a part colour and never used for failure (failure is `--signal`).
- Glass: cards over the stage use `color-mix(in srgb, var(--surface) 82%, transparent)` with `backdrop-filter:
blur(14px)`; under `html.lite` (see §5) the blur is off and the fill is solid.
- Part colours (owner, 2026-11-18): each **kind of part** has one pastel. New kinds for this page reuse the family by
  role (proposal; flag it in the PR so an owner can confirm):

| Role     | Token                  | Kinds                           |
| -------- | ---------------------- | ------------------------------- |
| Devices  | `--part-client` (mist) | laptop, terminal                |
| Compute  | `--part-server` (sky)  | server, app process, pipe stage |
| Routing  | `--part-lb` (lilac)    | load balancer, SSH link marker  |
| Memory   | `--part-cache` (peach) | cache                           |
| Storage  | `--part-db` (mint)     | database, file, folder, commit  |
| Messages | `--part-queue` (lemon) | queue                           |
| Workers  | `--part-worker` (lime) | workers                         |
| Edge     | `--part-edge` (rose)   | CDN                             |

- Status never replaces a part's colour except failure: `ok` adds a green halo (`--ok`), `busy` an amber halo
  (`--warn`), `fail` turns the part `--signal` with a red halo; `dim` lowers it to 35 %. In the dark theme keep
  failing parts clearly red (the old site's dimmed red read as brown: do not dim a failing part).

## 4. Code structure

```
src/three/world.ts      the renderer: createWorld(canvas, overlay, opts) → World | null
src/three/kinds.ts      one geometry builder per kind (rounded matte blocks; see below)
src/three/story.ts      scroll-driven chapters: mountStory(root, steps, opts)
src/three/blend.ts      pure maths: clamp, ease, lerp, lerpCamera, blendState (unit-tested)
src/three/quality.ts    pure quality ladder logic (unit-tested)
src/three/palette.ts    reads --part-* and status tokens from CSS, follows theme changes
src/scenes/types.ts     Scene, Part, Path, State, Step types (pure, no three import)
src/scenes/landing.ts   the landing world, the 4 chapter states, PART_INFO (pure data)
src/scripts/landing.ts  the page script: decides 3D or still, lazy-loads three, mounts the story
src/components/*.astro  the sections in §2
tests/scenes.test.ts    scene data is valid; every path's ends exist; every chapter links real lesson slugs
tests/blend.test.ts     blend/ease/camera maths; quality ladder steps
```

**A scene is data** (`src/scenes/types.ts`), never three.js objects:

```ts
type Kind =
  | 'laptop'
  | 'terminal'
  | 'folder'
  | 'file'
  | 'process'
  | 'commit'
  | 'server'
  | 'lb'
  | 'cache'
  | 'db'
  | 'queue'
  | 'worker'
  | 'cdn';
interface Part {
  kind: Kind;
  x: number;
  z: number;
  name: string;
  label?: string;
}
interface Scene {
  parts: Record<string, Part>;
  paths: Record<string, [from: string, to: string]>;
}
type Status = 'idle' | 'ok' | 'busy' | 'fail' | 'dim' | 'hidden';
interface State {
  parts?: Record<string, Status>;
  paths?: Record<string, 'on' | 'off' | 'fail'>;
  tags?: Record<string, string>;
  flow?: number; /* request dots per second */
}
interface Camera {
  target: [number, number];
  distance: number;
  azimuth: number;
  elevation: number;
}
interface Step {
  scene: Scene;
  state: State;
  camera: Camera;
  cameraPhone?: Partial<Camera>;
}
```

**World API** (`src/three/world.ts`):

- `createWorld(canvas, overlay, { reduced, label })` returns `null` when WebGL is missing or context creation throws.
- `setScene(scene, { instant })`: adds new parts (rise from the floor), removes gone ones (sink), keeps the rest.
- `setState(state, { mix })` and `setCamera(camera)`: the story drives them every frame from the blend.
- `onPick(cb)`: raycast click/tap → part id. `partScreenRect(id)` for placing the card.
- `setAside(amount)`: 0 = centre and full strength, 1 = aside and dimmed (§2.3).
- `dispose()`: frees geometry, materials, renderer; removes listeners.
- Labels/tags are HTML pills in `overlay`, positioned from projected 3D points each frame (crisp at any zoom).
- Renders only while the canvas is on screen (`IntersectionObserver`) and the tab is visible.

**Look of the models:** single matte blocks with slightly rounded edges (`ExtrudeGeometry` of a rounded rectangle,
small bevel), `MeshStandardMaterial` roughness about 0.8, one key light + hemisphere light, soft contact shadow under
each part (a blurred radial texture on a plane is enough; real shadow maps only at quality 0). Small marigold
indicator lights on servers. Kinds:

- `laptop`: a thin base + an open lid. `terminal`: a dark slab with a mono prompt drawn on a canvas texture (`$ _`).
- `folder`/`file`: flat tiles (file a thinner tile with a folded corner). `process`: a short rounded box.
- `commit`: a small round puck. `server`: a cube with two indicator slots. `lb`: a hexagonal puck. `cache`: a low box.
- `db`: a stack of three cylinders. `queue`: a long low slab with partition grooves. `worker`: an octagonal puck.
  `cdn`: a sphere on a short stand.
- Paths: thin lines on the floor; request dots travel them at `state.flow`; a failing path turns `--signal`.

**Quality ladder** (`quality.ts` + `world.ts`): 0 full (shadow map, antialias, up to 2× pixels) → 1 light (contact
shadows only, up to 1.5×, `html.lite` turns glass blur off) → 2 lighter (up to 1.25×) → 3 lowest (1×, 30 fps).
Antialiasing stays on at every level (sharpness is traded last). Start at 1 on phones with ≤ 4 cores, ≤ 4 GB memory
or Data Saver. A watchdog steps down after two slow 2-second windows (< 45 fps) and back up after a long fast spell.
Remember the level for 12 hours in `localStorage` (`tk-3d-q`, wrapped in try/catch).

**Page script** (`src/scripts/landing.ts`), in order:

1. If `prefers-reduced-motion: reduce`, or no WebGL (`canvas.getContext('webgl2')` fails), or Save-Data: keep the
   still SVG and stop. The chapters then read as normal sections (no pinning, class `flat` on the story root).
2. Otherwise wait until the stage is near the viewport (`IntersectionObserver`, 200 px margin) and the browser is idle
   (`requestIdleCallback`, with a `setTimeout` fallback), then `import('../three/world')` (Vite splits three.js into
   its own chunk). The still SVG stays until the first frame is drawn, then fades out over 200 ms.
3. Mount the story; wire the hint pill, tap cards, chapter rail, theme following (`MutationObserver` on
   `data-theme`, re-read the tokens).

**No-JS and SEO:** all words, links, counts and the still SVG are in the built HTML. The canvas is decoration
(`aria-hidden`), the stage has an accessible name for the still picture ("A small system: a laptop, a terminal, a Git
history, a server and, later, a whole system").

## 5. Performance and safety budgets

- The words of the hero render with no JavaScript; the 3D chunk loads after first paint and never blocks LCP.
- JavaScript for the 3D, gzipped: three.js plus our code under **200 KB**, imported from `three` only as needed.
- Steady frame time on a mid phone at quality 1: 60 fps target; the ladder handles the rest.
- CSP stays `script-src 'self'` (no inline scripts, no eval, no CDN). No new network origins.
- No `localStorage` read without try/catch. No timers drive the story.
- `dispose()` on page hide (`pagehide`) and when the stage leaves the DOM.

## 6. Dependency and build constraints in this environment

- The session that builds this **cannot reach the npm registry and cannot run `npm ci`, the build or the tests
  locally**. CI (`ci.yml`) is the only check. Push small commits and read CI's result after each.
- Add `three` as a dependency pinned to an exact version, and add its `node_modules/three` entry to
  `package-lock.json` by hand (`version`, `resolved` from `https://registry.npmjs.org/three/-/three-<v>.tgz`,
  `license: MIT`; leave `integrity` out if it cannot be computed). three.js has no dependencies of its own. If CI's
  `npm ci` rejects the lockfile, stop and report it: an owner will run `npm install three@<v>` once and push the lock.
- `@types/three` brings many transitive packages; do not add it now. Add `src/types/three-shim.d.ts` declaring only
  the parts of the three.js API this code uses (enough for `astro check` under `strict`), with a comment that it is
  replaced by `@types/three` when installs work.
- Do not vendor three.js into the repository and do not copy any file from the old repository.

## 7. Done when

- CI green: format, lint, `astro check`, tests (new tests in §4 included), build, wrangler dry run, audit, actionlint.
- The page builds from the live API with the four chapters linking the real lesson slugs in §2.3.
- `/code-review` run on the PR, findings fixed or answered, re-run.
- The PR body says `Closes #9`, lists the colour-role proposal (§3) for an owner to confirm, and has screenshots if
  the session can take them (otherwise says so).

## 8. As built

Where the code differs from, or adds to, the spec above (the reasons are in the pull request):

- `Path` has an optional third entry, the kind of a small marker halfway along the line (`ssh` uses `lb`, so the SSH
  link marker is lilac).
- `Step` has optional `beats`: extra states played one after another while the reader stays on the chapter, scroll
  position and no timers. Chapter 4 uses them for the busy database, the failing server and the healthy end.
- The stage is one sticky layer behind the hero and the chapters. The hero's still picture is an empty place in the
  page that the world stands over (`slotPlacement` in `blend.ts`), on every screen size.
- `World` also has `setPlacement`, `onFrame`, `visibleParts`, `refreshTheme` and `firstFrame`; `setAside` is a shortcut
  for a placement. `setState` takes `{ from, mix }` to show a blend of two states.
- Stretches (`STRETCHES`) are drawn as floor plates with a caption, and the same data draws the still pictures
  (`src/scenes/still.ts`) in the hero, the chapters and the course cards.
- `three` is pinned in `package.json`; the lockfile entry was written by hand without an `integrity` field.
- `src/types/three-shim.d.ts` declares only the three.js API in use.
