# Render brief: narrated video "Database indexing"

Goal: an 8-minute landscape video (11 chapters) that teaches database indexing through Uber Eats' orders table, for
engineers preparing for system design interviews. It is a **draft with a stand-in voice**: the real voice replaces
the clips later and every cue moves with it, so all timing must come from word cues.

Work in `/home/user/prototype-katta-web/tools/video/database-indexing/` (call it HERE). Base the style on the worked
example `/home/user/prototype-katta-web/tools/video/url-shortener/`: read its `README.md`, `render/kit.js` and two or
three of its `render/scenes/*.js`. HERE already has the copied render code (engine, kit, common.css set to the
Concepts **lilac** accent, fonts, prep_data, render, compose, lint, figtest), `scenes.json`, the stand-in `audio/`,
and `render/data.js` / `render/timeline.json` from `prep_data.js`. Your job: build `render/src/figs.json` (step 0),
write the 11 scene files `HERE/render/scenes/<id>.js`, look at frames, render, compose, check. **Do not commit or
push; do not touch any git state, or any file outside HERE** except the scratch copy in step 0.

The guide is `/home/user/context/08-VIDEOS-AND-REELS.md`. Read only these parts, by line range (`grep -n '^## '`
gives the starts): section 3 (colours), section 6 (pipeline, engine API, scene rules), section 8 (the video, step by
step), section 11 (checks), section 13 (mistakes). Don't read the rest.

**Saving usage:** cut command output (`2>&1 | tail -n 40`); look at sampled PNGs for one chapter at a time; don't
paste files into your report.

Outputs:
- `HERE/out/database-indexing.mp4`: 1920×1080, 30 fps, H.264 yuv420p (CRF 17), AAC 48 kHz 192k, `+faststart`, about
  −16 LUFS, true peak ≤ −1.5 dBTP (compose.py does this).
- `HERE/out/database-indexing.srt`, `HERE/out/contact-sheet.png`, `HERE/out/check/`.

## Step 0: the figures JSON
The article is paid and not in `READY_MODULES`, so the normal build skips it. A scratch copy is already patched for
it: run `bash /tmp/claude-0/s/618644276236/scratchpad/shot78/rebuild.sh`, then copy
`/tmp/claude-0/s/618644276236/scratchpad/r78/web/frontend/site3d-figs/concepts--database-indexing.json` to
`HERE/render/src/figs.json`. Check it has the 14 ids: `ix-scan`, `ix-btree-find`, `ix-range`, `ix-btree-split`,
`ix-composite`, `ix-covering`, `ix-plan`, `ix-cost`, `ix-lsm-write`, `ix-lsm-read`, `ix-hash`, `ix-geo-band`,
`ix-inverted`, `ix-gsi`. Then re-run `node render/prep_data.js` if it reads figs.

## Inputs
- Voice: `HERE/audio/<id>.mp3` and `<id>.words.json`, one per chapter (a local stand-in voice; `audio/STANDIN.txt`).
  **Never call any ElevenLabs tool. Never run `standin_voice.py` or `prep_words.js`.** Don't edit the narration in
  `scenes.json`.
- `HERE/scenes.json`: per chapter `id`, `heading`, `narration` and `visuals` (the beats; follow them, improve a beat if
  a visual explains better).
- Figures: each loops in 4 steps of 2.45 s (`STEP`), so `S.fig(id, { anchors: [[time, step], …] })` works as in
  url-shortener. They are drawn 640 px wide; at `w: 1560` their small mono labels are about 24 px, under the 28 px
  rule. Use a figure where its bold labels carry the idea, and draw the key numbers and labels yourself as panels
  where they must be read (section 8.6, and "Figures too small" in section 13).

## Chapters (cue every beat from the words; `S.cue('phrase')` throws if the phrase isn't spoken)
Lengths (stand-in): s00-open 19.4 s, s01-scan 44.5, s02-btree 46.9, s03-column-order 47.5, s04-partial-covering 54.5,
s05-plans 49.6, s06-cost 50.2, s07-lsm 50.7, s08-places-words 50.7, s09-sharded 54.2, s10-recap 22.5 (total 8:07).
Every numbered chapter ends with a sentence starting "In the interview," → `S.dimMain(tipAt)` and
`S.tip(tipAt, '<short rule>')` with the tip text from `visuals`.
- s00-open: `S.chapterHold = 0.9`; hide the title card when the story starts. Priya (New York, 7:30 pm) taps My orders;
  a spinner; the cost of a full scan appears.
- s01-scan: the table as 3.7 million pages (~100 rows each, 30 GB), a read head sweeping, a counter to about 15 s at
  2 GB/s in alert red; then the index: four page reads in lilac, only her table pages in green.
- s03-column-order: this is the heart of the reel too; make (customer_id, created_at) serving "her latest 20" and
  failing "every order since 7 pm" very clear. The rule on screen: equality first, range or sort last.
- s06-cost: one insert, four writes, counted; 8 indexes → 9 writes.
- s07-lsm: Leo's pings, 12,500 writes a second; caption and on-screen text say **LSM** (the narration says "L S M").
- s10-recap: a checklist ticking as spoken, then the end card with `tech.katta.cc` ("The full lesson", not "free":
  the article is paid).

## Look and layout (strict)
- tech.katta.cc dark theme (section 3): page `#121218`, cards `#1C1B24`, white and two greys for text; the accent is
  the Concepts **lilac** (`--acc` `#C98BFF`, `--acc-edge` `#E8D2FF`, already set in common.css). One accent per frame.
  Red `#FF8A8A` only for a cost or a failure, green `#75D079` only for the fix. Sky for the user's phone. **Never
  marigold or yellow-gold.** No music, no stock footage, no sound effects.
- Main content between y 120 and 930, 100 px or more at the sides; text ≥ 28 px (most ≥ 36 px), headings 64–104 px.
- One main panel at a time (`S.sequence`), something moves at all times, no frame still for more than 3 s, nothing
  travels over text. Time only from cues; start motion 0.05–0.4 s before the word. No randomness at seek time.
- Facts must match the article (`/home/user/prototype-katta-api/content/articles/concepts/database-indexing.json`):
  Priya (New York), Leo (rider, Virginia), Kenji (support, order 9101), Sofia; 400 million rows, about 100 rows a
  page, 3.7 million pages, about 30 GB, about 15 s at 2 GB/s, 250 keys a page, 4 levels, about 12 GB of index, about
  0.1 ms a page from SSD; covering index INCLUDE (id, status, total_cents); global indexes "a few seconds behind".
  Don't invent numbers that aren't in the article (shard response times, for example: show bars, not ms).
- No assistant or model names, no other learning sites' names, anywhere.

## Verify (required)
1. For each chapter: `NODE_PATH=$(npm root -g) node render/render.js <id> --png <times>` at every beat, and
   `node render/lint.js <id>`; look at the PNGs (Read tool) and fix.
2. `node render/render.js --all --jobs 2`, then `python3 render/compose.py` only if no chapter failed.
3. ffprobe (codec, size, fps, duration = `render/timeline.json` totalSec), loudness (ebur128), the contact sheet and a
   few full-size frames; look at them. Fix and re-render as needed.

Report back briefly: output paths, duration, loudness and true peak, what you looked at, anything unsure.
