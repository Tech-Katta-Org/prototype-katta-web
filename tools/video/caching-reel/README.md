# Reel: "Your cache can knock your database over" (Caching, cache-aside)

A vertical reel (1080x1920, 30 fps, about 47 s) for Instagram, YouTube Shorts and LinkedIn: cache-aside, the pattern
most apps use, and its two traps (a stale price after a write, and the stampede when a hot key expires). It uses the
template of `../request-travels-reel/` (frame engine, kit, colours, fonts, caption pill, end card) with one central
picture that stays on screen the whole reel; the globe of the template is switched off. The research, the words, the
scene table and the colours are in `PREPRODUCTION.md` (the source of truth); the words are in `scenes.json`
(`narration`, used as written), the post is in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), about 45.8 s of voice and
47.4 s in all. Every picture is cued from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it.
Never commit `audio/`.

The only invented traffic number is "5,000 requests at 7 pm for one menu" (our own estimate, shown with "Our own
estimates, not Uber's."); 1 ms / 20 ms and the 10 minute TTL are also our own round numbers.

The picture: Sofia's phone (top left) and the app server (top centre); below them Redis (a box with one key row
`menu:812 -> ...` and its `TTL`) on the left and the database (a cylinder with one row `menu:812 . $14` and a load bar)
on the right; a big line above shows the latency or the count. Three step chips sit under it during "cache-aside",
step tags under Redis and the database during the write, a card for the overwrite race, 25 dots for the 5,000
requests, a queue labelled "waiting" and a lock tag "rebuilding" for the fix. Shapes are periwinkle on indigo (the
globe's palette), told apart by shape and label. Coral is only the request and the problem; white is the answer and
the good state; grey is waiting. No green, mint, peach, yellow or red.

```
scenes.json              narration, "display" (spoken numbers shown as figures: "five thousand" -> "5,000"),
                         the caption chunks (1-4 words, hand-written), the hold after the voice
render/scenes/reel.js    the whole reel; every time in it is a word cue. Beats: hook (load bar full), "Cache-aside" steps,
                         HIT 1 ms, MISS 20 ms (counts up), saves a copy (TTL 10:00), Trap 1 (stale price, update DB then
                         delete key), Overwrite race card, next read 1 ms, Trap 2 (7:00 PM, TTL runs out, 5,000 dots,
                         bar overflows), the fix (1 rebuild, rest wait), end card ("Caching")
  engine.js, kit.js      frame engine (captions with word highlight, audit, lint) and drawing helpers (the template's)
  common.css, fonts/     tech.katta.cc's dark theme and the guide's colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: caching-reel.mp4, cover.png, contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated and not committed.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find
`playwright` or `playwright-core`; `CHROME_PATH` can point at an installed Chrome):

```sh
python3 ../standin_voice.py . --id reel   # the stand-in voice
node render/prep_data.js
node render/render.js --audit             # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png
python3 render/compose.py                 # out/caching-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 18,28.3` writes `out/samples/`.
