# Render brief: narrated video "Design a URL shortener: one tap, the right page"

Goal: an 8-minute landscape video (11 chapters) that teaches the whole URL shortener design, told through Uber Eats'
tracking and promo links, for engineers preparing for system design interviews. It is a **draft with a stand-in
voice**: the real voice replaces the clips later and every cue moves with it, so all timing must come from word cues.

Work in `/home/user/prototype-katta-web/tools/video/url-shortener/` (call it HERE). Base it on the worked example
`/home/user/prototype-katta-web/tools/video/networking-essentials/` (read its README, `render/engine.js`, `render/kit.js`
and two or three of its `render/scenes/*.js` to learn the style). HERE already has the copied render code (engine, kit,
common.css set to the mint accent, fonts, prep_data, render, compose, lint, figtest), `scenes.json`, the stand-in
`audio/`, and `render/src/figs.json` (this article's 14 figures). `render/prep_data.js` has been run. Your job: write
the 11 scene files `HERE/render/scenes/<id>.js`, look at frames, render, compose, check. Do not commit or push; do not
touch any git state or any file outside HERE.

The guide for all of this is `/home/user/context/08-VIDEOS-AND-REELS.md` sections 3 (colours), 6 (pipeline, engine
API, scene rules), 8 (the video, step by step) and 11 (checks). Follow it.

Outputs:
- `HERE/out/url-shortener.mp4`: 1920×1080, 30 fps, H.264 yuv420p (CRF 17), AAC 48 kHz 192k, `+faststart`, about −16 LUFS,
  true peak ≤ −1.5 dBTP (compose.py does this).
- `HERE/out/url-shortener.srt`, `HERE/out/contact-sheet.png`, `HERE/out/check/`.

## Inputs
- Voice: `HERE/audio/<id>.mp3` and `<id>.words.json`, one per chapter (a local stand-in voice; `audio/STANDIN.txt`
  lists them). **Never call any ElevenLabs tool. Never run `standin_voice.py` or `prep_words.js`.** Do not edit the
  narration in `scenes.json`.
- `HERE/scenes.json`: per chapter, `id`, `heading`, `narration` and `visuals` (the plan; follow it, improve it if a
  visual explains better).
- Figures: `HERE/render/src/figs.json`, ids `us-two-links`, `us-numbers`, `us-row`, `us-flow`, `us-hash-clash`,
  `us-blocks`, `us-guess`, `us-301-302`, `us-cache`, `us-edge`, `us-regions`, `us-new-link`, `us-shards`, `us-clicks`.
  Each loops in 4 steps of 2.45 s (the engine's `STEP`), so `S.fig(id, { anchors: [[time, step], …] })` works as in
  networking. They are drawn 640 px wide: at `w: 1560` their small mono labels are about 24 px, under the 28 px rule.
  Use a figure where its bold labels carry the idea, and draw the key numbers and labels yourself as panels where
  they must be read (section 8.6, and "Figures too small" in section 13).

## Chapters (cue every beat from the words; `S.cue('phrase')` throws if the phrase isn't spoken)
Chapter lengths (stand-in): s00-open 19.1 s, s01-two-links 37.0, s02-numbers 48.2, s03-api 47.9, s04-design 34.7,
s05-codes 57.2, s06-redirect 50.4, s07-cache 49.7, s08-regions 53.9, s09-clicks 36.3, s10-recap 27.5 (total 7:38).
The `visuals` in `scenes.json` are the beats. Every numbered chapter ends with one sentence starting "In the
interview," → `S.dimMain(tipAt)` and `S.tip(tipAt, '<short rule>')` with the tip text from `visuals`.
- s00-open: `S.chapterHold = 0.9`, hide the title card when the story starts; phone with the text message and the
  link `zot.to/4fRk2QxT9mb`, tap, dot to `zot.to` (Virginia), 302 back, the tracking page "Order 9101 · on its way".
- s02-numbers: big numbers counting (`1,200 / s`, `120,000 / s`, `350,000 / s`, `50 GB / day`, `18 TB / year`), and the
  two code-length bars (6 characters in alert red, 7 in mint).
- s06-redirect: the 301/302 lanes are the heart of the reel too; make them very clear.
- s08-regions: Arjun's four round trips Mumbai→Virginia, 200 ms each, total counting to about 800 ms in alert red.
- s10-recap: a checklist ticking as spoken, then the end card with `tech.katta.cc`.

## Look and layout (strict)
- tech.katta.cc dark theme (section 3): page `#121218`, cards `#1C1B24`, white and two greys for text; the accent
  is the Interview guides **mint** (`--acc` `#3DDC97`, `--acc-edge` `#B4F3D6`, already set in common.css). One accent
  per frame. Red `#FF8A8A` only for a cost or a failure, green `#75D079` only for the fix. Sky for the user's phone.
  **Never marigold or yellow-gold.** No music, no stock footage, no sound effects.
- Main content between y 120 and 930, 100 px or more at the sides; text ≥ 28 px (most ≥ 36 px), headings 64–104 px.
- One main panel at a time (`S.sequence`), something moves at all times, no frame still for more than 3 s, nothing
  travels over text. Time only from cues; start motion 0.05–0.4 s before the word. No randomness at seek time.
- Facts must match the article (`/home/user/prototype-katta-api/content/articles/interview-questions/url-shortener.json`):
  Priya (New York), Leo (rider), Amara (London), Arjun (Mumbai), order 9101, `zot.to/4fRk2QxT9mb`,
  `zot.to/pizza-friday`, `https://www.ubereats.example/offers/pizza-friday`, regions Virginia, Frankfurt, Mumbai, the numbers
  above, blocks of 10,000, 4 random characters, 1 chance in 14.8 million, 20 million rows ≈ 10 GB, s-maxage=60.
  Only documentation IP addresses if any (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24).
- No assistant or model names, no other learning sites' names, anywhere.

## Verify (required)
1. For each chapter: `NODE_PATH=$(npm root -g) node render/render.js <id> --png <times>` at every beat, and
   `node render/lint.js <id>`; look at the PNGs (Read tool) and fix.
2. `node render/render.js --all --jobs 2` (another render runs on this machine), then `python3 render/compose.py`
   only if no chapter failed.
3. ffprobe (codec, size, fps, duration = `render/timeline.json` totalSec), loudness (ebur128), the contact sheet and
   full-size frames at several moments; look at them. Fix and re-render as needed.

Report back briefly: output paths, duration, loudness and true peak, what you looked at, anything unsure.
