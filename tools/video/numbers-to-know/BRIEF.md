# Render brief: narrated video "Numbers to know"

Goal: an 8-minute landscape video (10 chapters) that teaches the numbers for system design through Uber Eats' Friday
dinner peak in Virginia. It is a **draft with a stand-in voice**: all timing comes from word cues.

Work in `/home/user/prototype-katta-web/tools/video/numbers-to-know/` (HERE). It already has the render code (lilac
accent), `scenes.json`, the stand-in `audio/`, and `render/data.js` / `render/timeline.json` from `prep_data.js`.
**Follow the render brief of the previous video, `../database-indexing/BRIEF.md`, for everything not said here:**
the guide sections to read, saving usage, the engine notes, "Look and layout (strict)" and "Verify (required)". Its
newest working scene code is `../database-indexing/render/scenes/*.js` and `render/kit.js` there (helpers chip, show,
above, under, beside, rng, stepmap): reuse its patterns. Lessons from it: chapter title cards hold big for
`S.chapterHold` (default 1.55 s), so first panels appear at 1.6 s or later; figures loop near 9.8 s, so cap the last
step's hold at about 2.15 s; draw key numbers as large tiles beside a figure, as its labels are small.

**Do not commit, push, switch branches or touch git state. Never call any ElevenLabs tool.** Repo is on local branch
`local/numbers-to-know`.

## Step 0: the figures JSON
The article is paid, so the normal build skips it. Copy
`/tmp/claude-0/s/618644276236/scratchpad/r78/web/frontend/site3d-figs/concepts--numbers-to-know.json` to
`HERE/render/src/figs.json` (check it has the 12 ids nm-peak, nm-latency, nm-old-new, nm-machine, nm-fit, nm-db-read,
nm-db-load, nm-cache, nm-app, nm-log, nm-decide, nm-nines), then re-run `NODE_PATH=$(npm root -g) node
render/prep_data.js` (it embeds the figures into data.js).

## Chapters
Lengths (stand-in): s00-open 23.6 s, s01-peak 50.7, s02-latency 55.1, s03-machine 55.4, s04-database 54.9, s05-cache
51.4, s06-app 56.1, s07-writes 60.9, s08-decide 55.1, s09-recap 23.2 (total about 8:03). Follow each chapter's
`visuals` in `scenes.json`. Every numbered chapter ends with "In the interview," → `S.dimMain(tipAt)` and
`S.tip(tipAt, '<tip from visuals>')`.
- s00-open: show "Our own estimates, not Uber's." on screen while it is said.
- s01-peak: the six rates as a log-scale bar race (50 → 350,000), the factor of 7,000.
- s02-latency: the ladder, memory to India, on a log scale; the slowest rung in red.
- s03-machine and s04-database: Uber Eats' data and load against one machine, to scale, with a green "fits".
- s08-decide: estimate → compare → decide, then the nines table.
- s09-recap: a checklist ticking as spoken, then the end card `tech.katta.cc` ("The full lesson", not "free").
- Captions: never split "Uber Eats" across two captions (if prep's phrase builder splits it, keep the name as one
  caption word in `render/prep_data.js`), and caption "each extra nine" with the word, not "9".

Facts must match `/home/user/prototype-katta-api/content/articles/concepts/numbers-to-know.json`; don't invent numbers.

Report back briefly: output paths (`out/numbers-to-know.mp4`, `.srt`, `contact-sheet.png`), duration, loudness and
true peak, what you looked at, anything unsure.
