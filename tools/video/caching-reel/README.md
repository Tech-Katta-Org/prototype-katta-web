# Reel: "95 of 100 reads skip the database" (Caching)

A vertical reel (1080x1920, 30 fps) for Instagram, YouTube Shorts and LinkedIn, one idea from the caching lesson:
a cache that keeps each menu in memory takes 95 of every 100 reads away from the database, and deleting the key when the
menu is edited keeps the prices fresh. It uses the template of `../request-travels-reel/` (frame engine, kit, colours,
fonts, caption pill, end card) with one central picture that stays on screen the whole reel; the globe of the template
is switched off. The words are in `scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), about 32.9 s of voice and
34.5 s in all. Every picture is cued from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it.
Never commit `audio/`.

The numbers are **our own estimates for an imagined example**, not Uber's: 50,000 menu reads a second, one database
takes 10,000, the cache answers 95 of every 100 so the database sees 2,500; 1 ms from the cache, 20 ms from the database.
The line "Our own estimates, not Uber's." is on screen from the first number to the end card.

The central picture is three parts stacked, in the globe's palette (periwinkle shapes, told apart by shape and label,
not by hue): phones at the top (Sofia's phone and a crowd of small ones), a box labelled "cache · memory" in the middle,
a cylinder labelled "database" at the bottom. A big number above it shows the requests per second that reach the
database. Coral is only the request and the problem; white is the answer and the good state.

```
scenes.json              narration, "display" (spoken numbers shown as figures: "fifty thousand" -> "50,000"),
                         the caption chunks (1-4 words, hand-written), the hold after the voice
render/scenes/reel.js    the whole reel; every time in it is a word cue. Beat by beat:
                           hook       "Ninety-five of every hundred menu reads never reach the database."  big white hook over the resting stack, no caption
                           7 PM       "Seven p m in New York."                 big "7 PM" and "New York" in the number's place; Sofia's phone pulses
                           50,000     "Fifty thousand people a second open Uber Eats menus, Sofia among them."  the crowd lights up, the number counts to 50,000 (coral), a coral stream funnels into the database
                           limit      "The database takes ten thousand."       the database shakes and glows coral; the pipe snaps at "limit 10,000/s" with a white cross
                           cache      "So a cache keeps each menu in memory: one millisecond, not twenty."  the cache box appears with the menu ($14); short trip "1 ms", long trip around it "20 ms"
                           95%        "With ninety-five percent hits, the database sees just two thousand five hundred."  19 of 20 dots stop at the cache; the number falls to 2,500 and turns white; the database goes calm (white outline)
                           stale      "The catch: a cached price can go stale."  the database says $16, the cache still $14 (coral), a white "≠"
                           delete     "So delete the key when the restaurant edits its menu."  white cross on the key, the card goes, the next read fetches $16 (white) back into the cache
                           payoff     "Fast reads, fresh prices."              the line in the number's place, lit word by word
                           end card   "The full lesson is at tech dot katta dot cc."  wordmark, tech.katta.cc, "Caching", link in bio, the stack dimmed behind
  engine.js, kit.js      frame engine (captions with word highlight, audit, lint) and drawing helpers (the template's)
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
  vendor/                d3-geo, topojson and the world land outline (the template's; unused here)
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover | --audit | --lint | --video [--jobs 3]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: caching-reel.mp4, cover.png, contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated and not committed (`.gitignore`).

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
python3 render/compose.py                 # out/caching-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.

## Notes on the facts

- Uber Eats is an imagined example; every number is our own estimate, and the picture says so.
- 95% of 50,000 is 47,500 reads answered by the cache, so the database sees 5% = 2,500 a second, a quarter of its
  10,000 limit.
- The stale price ($14 against $16) is made up to show the problem; the fix shown is deleting the cached key on an
  edit, so the next read misses and fetches the fresh value.
