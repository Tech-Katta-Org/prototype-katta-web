# Reel: "One tap, sixty-four requests" (Timeouts and retries)

A vertical reel (1080x1920, 30 fps, about 42 s) for Instagram, YouTube Shorts and LinkedIn: when several layers each
retry, the attempts multiply along the call chain (4 x 4 x 4 = 64 calls for one tap), and the three rules that stop it
(retry at one layer, wait longer each time with jitter, retry only errors a retry can fix). It uses the template of
`../request-travels-reel/` (frame engine, kit, colours, fonts, caption pill, end card); the globe of the template is
switched off. The research, the words, the scene table and the colours are in `PREPRODUCTION.md` (the source of truth);
the words are in `scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), about 40.7 s of voice and
42.3 s in all. Every picture is cued from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it.
The narration spells "A-P-I" so the voice says the letters; `scenes.json` "display" shows it as "API". Never commit `audio/`.

The numbers are arithmetic, not traffic: three layers, each with one try and three retries, so 4 x 4 x 4 = 64 calls reach
the restaurant service. Uber Eats is an imagined example (no Uber traffic figures appear, so no disclaimer is shown).

The picture: a call chain from top to bottom (Sofia's phone, API, order service, restaurant service). Between two layers
is a band where the requests of that hop stand as dots: 4, then each splits into four (16), then each into four again
(64), so the multiplication is seen. Each layer shows the count it receives in big Geist Mono, counting up with the dots
that arrive; the restaurant service has a load gauge that turns coral and overflows. At "Three rules" the chain resets
into a compact row of four boxes at the top (counts 1, 4, 16, 64) and the area under it carries one rule at a time: the
formula 4 x 4 x 4 = 64 becoming 4 x 1 x 1 = 4, a timeline of waits 1 s, 2 s, 4 s with six clients (stacked coral, then
scattered white by jitter), and three error chips (timeout and 503 retry, 400 bad request never). Shapes are periwinkle
on indigo (the globe's palette); coral is only the request and the problem, white the answer and the good state, grey
waiting. No green, mint, peach, yellow or red.

```
scenes.json              narration, "display" ("sixty-four" -> "64", "A-P-I" -> "API"), the caption chunks
                         (1-4 words, hand-written), the hold after the voice
render/scenes/reel.js    the whole reel; every time in it is a word cue. Beats: hook (chain dim), one request walks the
                         chain, restaurant slows (gauge, clock), timeout + retry x3 chips, 4 -> 16 -> 64 dots and counts,
                         snapped line + white cross, "3 rules" (chain resets), rule 1 formula + retry x0, rule 2
                         timeline, jitter, rule 3 error chips, end card
  engine.js, kit.js      frame engine (captions with word highlight, audit, lint) and drawing helpers (the template's)
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover | --audit | --lint | --video [--jobs 3]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: retries-reel.mp4, cover.png, contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated and not committed.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find
`playwright` or `playwright-core`; `CHROME_PATH` can point at an installed Chrome):

```sh
../.venv/bin/python ../standin_voice.py . --id reel   # the stand-in voice
node render/prep_data.js
node render/render.js --audit             # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --video --jobs 3    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png
python3 render/compose.py                 # out/retries-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 18.6,25.2,30.4` writes `out/samples/`.

## Notes

- Every dot is a real request with its own start time; the counts on the layers are the number of dots that have arrived,
  so the numbers and the dots cannot disagree. A parent dot stays on screen, dimmed, after its four children leave.
- The jitter scatter comes from a fixed hash of the dot's number, so every render is identical.
- The timeline's gaps are drawn at the ratio 1 : 2 : 4.
