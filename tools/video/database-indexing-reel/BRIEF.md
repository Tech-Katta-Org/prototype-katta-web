# Brief: the Database indexing reel, step format (issue #78)

Make a 30–40 s vertical reel (1080×1920, 30 fps) for the paid article Database indexing. It teaches **one idea in
full** (column order) and points to the lesson on tech.katta.cc. Work in
`/home/user/prototype-katta-web/tools/video/database-indexing-reel/` (call it HERE). **Do not commit, push or change
git state. Never call any ElevenLabs tool.** Another agent is setting up `tools/video/database-indexing/` and may run
`setup_standin.sh` at the same time: if `tools/video/.venv` or `tools/video/models` is being created, wait for it to
finish (check again after a minute) instead of running the setup twice.

## Read first
- `/home/user/context/08-VIDEOS-AND-REELS.md` sections 3, 7.5, 9 (all of it, **including the STEP FORMAT note at its
  top**), 11, 13, 14.3.
- The step-format model: `/home/user/prototype-katta-web/tools/video/networking-reel/` (README, `render/`, and
  `render/scenes/steps.js`), and the newest reel `tools/video/url-shortener-reel/` (its `prep_data.js` caption
  handling, `.gitignore`, `POST.md`).
- The article: `/home/user/prototype-katta-api/content/articles/concepts/database-indexing.json` (section 3, "Column
  order is the design"). Facts must match it exactly.

## The script (decided; use these words exactly as the narration)
"Your index is there. The database isn't using it. Priya opens My orders. Uber Eats indexed customer id, then created
at. So her latest twenty orders are one jump and twenty steps. Now ask for every order since seven p m. Those orders
are spread through every customer's block, so the index can't find them. The database reads the whole table: four
hundred million rows. The fix: put the equality columns first, and the sort or range column last. In a system design
interview, say which queries your index can't serve. The full lesson is at tech dot katta dot cc."

## Beats (step format; every time from a word cue, `S.cue('…')`)
Header: a label per section ("THE HOOK" not shown; then "STEP 01 OF 03", "STEP 02 OF 03", "STEP 03 OF 03",
"THE FIX", "IN THE INTERVIEW"), the step bars, and a **running number: rows read** (starts hidden, shows `20` in step
2, counts up to `400,000,000` in step 3 in alert red, drops back to `20` in green at the fix).
1. **Hook** (frame 1, already readable, no fade from black): ~104 px, white, "Your index is there." / "The database
   isn't using it." with "isn't using it" in lilac; slow scale 1.04 → 1 and a pulsing lilac glow. No captions during
   the hook.
2. **"Priya opens My orders."**: a phone mock-up (sky), "My orders" tapped, New York, 7:30 pm.
3. **STEP 01: "Uber Eats indexed customer id, then created at."**: headline "One index, / two columns"; mock-up: a code
   card `CREATE INDEX ON orders (customer_id, created_at);` with the two columns lighting as spoken.
4. **STEP 02: "her latest twenty … one jump and twenty steps"**: headline "Her orders / sit together"; mock-up: a
   sorted list in customer blocks (75, 76, 77, 78), 77's block lit lilac, a jump arrow to its end, 20 entries light
   backwards. Running number `20`.
5. **STEP 03: "every order since seven p m … reads the whole table"**: headline "Since 7 pm? / Useless."; mock-up: the
   same list, matching entries scattered through every block in red, then the whole list sweeps; running number
   counts to `400,000,000` (alert red) with "≈ 15 s".
6. **THE FIX: "equality columns first … sort or range column last"**: headline "= first, / range last"; mock-up: two
   column chips reorder into place (`= columns` then `sort / range`); running number back to `20` (green).
7. **IN THE INTERVIEW: "say which queries your index can't serve"**: a tip card, lilac edge.
8. **End card** from "The full lesson": the wordmark, `tech.katta.cc` very large (fitted to 940 px), each part lit as
   spoken, "THE FULL LESSON" (not "free": the article is paid) and "Database indexing", a "link in bio" pill. Hold
   1.6 s after the voice; the last frame is not black.
Captions: the step format's two-line sentence captions, lit word by word (`S.ownCaptions = true`), showing digits and
code, not spoken forms ("20", "7 pm", "400 million", "tech.katta.cc"); a spoken group is never split across two
captions. The caption start and the cover time come from word cues, never fixed seconds.

## Steps
1. `cp -r ../networking-reel` as the base (then delete `render/scenes/reel.js`, `audio/*`, `out/`, `render/data.js`,
   `render/timeline.json`); make `steps` the default scene in `render.js` and `compose.py` (`SCENE = 'steps'`, files
   without a suffix); output `out/database-indexing-reel.mp4`. Accent: Concepts **lilac** (check `common.css` and
   every hard-coded accent colour). `.gitignore`: `out/`, `render/data.js`, `render/timeline.json`, `audio/` (stand-in,
   never committed). `render.js` must fail when ffmpeg exits non-zero; `compose.py` −14 LUFS, TP −2.5 before AAC.
   No `Math.random`.
2. `scenes.json` (reel shape, section 9.3) with the narration above, the voice object from
   `tools/video/url-shortener/scenes.json`, and `beats`.
3. Stand-in voice: `tools/video/.venv/bin/python tools/video/standin_voice.py tools/video/database-indexing-reel --id reel`
   (after `setup_standin.sh` exists; see above). Then write `captions` by hand from the words file (1–4 words each,
   covering every word in order) and run `prep_data.js`.
4. Write `render/scenes/steps.js` from the networking model. Sample PNGs at every beat, `--audit`, fix; render the
   video with `--jobs 2`, the cover (`--cover`), and `compose.py`.
5. `POST.md` from the template (section 14.3), for a **paid** article: link in bio
   `https://tech.katta.cc/learn/concepts/database-indexing`; caption with the hook, the three steps, the number, the
   fix, the interview line, "📖 Full lesson: Database indexing. Link in bio → tech.katta.cc"; 10–15 hashtags; alt
   text ("The full lesson is at tech.katta.cc."); first comment `Which query would your index miss? Full lesson: link
   in bio`.
6. `README.md` (how to rebuild) and `BRIEF.md` = a copy of this brief.

## Verify (required)
ffprobe (H.264 High, yuv420p, 1080×1920, 30 fps, AAC 48 kHz, duration = timeline total ± 1 frame), loudness
(≈ −14 LUFS, true peak ≤ −1 dBTP), the contact sheet (every tile), full-size frames at every beat, the cover and its
grid crop (`crop=1080:1350:0:285`). Look at all of them (Read tool). Text ≥ 40 px, all inside x 60–1020, y 250–1480.
No marigold or yellow; no other learning sites' names (grep).

Report back briefly: output paths, duration, loudness and true peak, what you looked at, anything unsure.
