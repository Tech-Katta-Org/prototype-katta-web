# Reel: "Sharding is easy, the shard key is the hard part" (Sharding)

A vertical reel (1080x1920, 30 fps, 48.8 s) for Instagram, YouTube Shorts and LinkedIn: sharding is easy, the shard key is
the hard part. Three keys are tried on the same four shards: city (a hot shard), hashed order id (even writes, but a
customer's own orders scatter, so a read asks all four shards), hashed customer id (even writes and one shard per customer).
It uses the template of `../request-travels-reel/` (frame engine, kit, colours, fonts, caption pill, end card) with one
central picture that stays on screen the whole reel; the globe of the template is switched off. The research, the words,
the scene table and the colours are in `PREPRODUCTION.md` (the source of truth); the words are in `scenes.json`
(`narration`, used as written), the post is in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), about 47.2 s of voice and
48.8 s in all. Every picture is cued from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it.
Never commit `audio/`.

The numbers are **our own estimates for an imagined example**, not Uber's: 30,000 order writes a second, one database
takes 10,000, four shards, New York 40% / Chicago 25% / LA 20% / Miami 15% (12,000 / 7,500 / 6,000 / 4,500), a hash gives
7,500 each. "Our own estimates, not Uber's." is on screen from the first number until the rule card.

The picture: four shards (cylinders S1-S4, periwinkle on indigo) with a load bar each and a dashed limit line at 10,000/s;
above them a card that is the key card (`shard = f(key)` and the three fields of an order as chips, the key in use lit
white) for the writes tests and Sofia's phone ("Past orders", her five order dots) for the read tests; a top line with the
current number or verdict; a scorecard at the bottom (`city x hot shard`, `order id x scatter reads`, `customer id v even +
one shard`) that keeps the result of each key. Coral is only the request or the problem (the part of a bar over the limit,
a scatter request, the x marks); white is the answer and the good state; grey is waiting. Failures are a snapped line plus
a white cross. No green, mint, peach, yellow or red.

```
scenes.json              narration, "display" (spoken numbers shown as figures: "thirty thousand" -> "30,000"),
                         the caption chunks (1-4 words, hand-written), the hold after the voice
render/scenes/reel.js    the whole reel; every time in it is a word cue. Beats: hook (key icon over four dim shards),
                         the one database takes 30,000 writes/s (limit 10,000), split into four shards, key card + one
                         order dot, "Try city" (bars 12,000 / 7,500 / 6,000 / 4,500, snapped line, cross, scorecard),
                         "Try order id, hashed" (7,500 each, ticks), Sofia's past orders (dots in S1 S2 S3 S4 S2, four
                         requests, replies one by one, S3 late with a clock), "Try customer id, hashed" (even, dots gather
                         in S2, one request, one reply), rule card, end card ("Sharding")
  engine.js, kit.js      frame engine (captions with word highlight, audit, lint) and drawing helpers (the template's)
  common.css, fonts/     tech.katta.cc's dark theme and the guide's colour scheme, Instrument Sans, Geist Mono; the caption
                         pill sits at y 1380-1480 here so the scorecard has its own rows above it
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover | --audit | --lint | --video [--jobs 3]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: sharding-reel.mp4, cover.png, contact-sheet.png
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
python3 render/compose.py                 # out/sharding-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 18.9,29.1,37.6` writes `out/samples/`.

## Notes

- The bar scale doubles when the database splits (30,000 fills one track; 15,000 fills a shard's track) so the 10,000 line
  stays readable; the number under each shard says the true figure.
- The hash ranges 0-24 ... 75-99 are the four buckets of a hash taken modulo 100; each shard owns a quarter.
- Sofia's five orders sit in S1, S2, S3, S4, S2 while the key is the order id, and gather in S2 when it is the customer id.
