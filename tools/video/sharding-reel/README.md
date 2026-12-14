# Reel: "Three fine, one on fire" (Sharding), v3 attention

A vertical reel (1080x1920, 30 fps, 33.6 s with the stand-in voice) for Instagram, YouTube Shorts and LinkedIn. One hero for the
whole reel: four tall shard cylinders that double as gauges (the fill is the writes a second; a dashed line is the 10,000 limit).
Frame 0 already shows three cool, dim shards and New York glowing coral, on fire and cracking, with the huge text "3 fine.
1 on fire.". A short rewind, then the cause: orders sharded by city, "40%", "12,000" shooting past the dashed "10,000", the hot
shard melts (snapped crack + white cross). A hard cut to calm: THE FIX, `key = hash(customer_id)`, four white bars level at
7,500 (EVEN), Sofia's five orders fly into one shard (S2), one big white arrow beside four crossed-out coral ones (ONE
QUERY), the rule "Shard by what you query.", the save prompt and the end card (tech.katta.cc, Sharding, link in bio).
`PREPRODUCTION.md` (v3) is the source of truth; the words are in `scenes.json`, the post in `POST.md`.
It reuses the frame engine, kit, colours, fonts and caption pill of `../caching-reel/` (globe switched off).

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), 31.0 s of voice. Every picture is cued
from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it. Never commit `audio/`.
"Our own estimates, not Uber's." is shown once, while 40% / 12,000 / 10,000 are on screen. The numbers are our own estimates for
an imagined example. Every bar is drawn to scale against the dashed 10,000 limit line (New York 12,000 above it; Chicago 7,500, LA 6,000, Miami 4,500 below it; the hash bars at 7,500 are 75% of its height).

```
scenes.json              narration, "display" ("forty percent" -> "40%", ...), caption chunks, hold after the voice (2.6 s)
render/scenes/reel.js    the whole reel, one SVG per frame; times are word cues
                           0-3.4 s   hook: 3 fine, 1 on fire; "fire" turns the text into ON FIRE
                           rewind    BY CITY; key chip "shard key: city", city labels stamped; 40%; 12,000; limit line; > 10,000; 3 fine; MELTING
                           "So shard" hard cut: THE FIX; key = hash(customer_id); S1-S4; EVEN at 7,500; Sofia's orders into S2; ONE QUERY vs four
                           "Pick"    whip pan: the rule; hard cut: save prompt; end card
  engine.js, kit.js      frame engine (captions, audit, lint) and drawing helpers (the template's)
  common.css, fonts/     colour scheme (globe palette only)
out/                     generated, not committed: sharding-reel.mp4, cover.png, contact-sheet.png
```

## Rebuild

From this folder (`NODE_PATH` must find `playwright`):

```sh
../.venv/bin/python ../standin_voice.py . --id reel   # the stand-in voice
node render/prep_data.js
node render/render.js --audit             # text inside x 60-1020, y 250-1480, >= 40 px
node render/render.js --lint              # which scene is on screen over time
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png
python3 render/compose.py                 # out/sharding-reel.mp4 (-14 LUFS) and out/contact-sheet.png
```

To check a moment: `node render/render.js --png 0,0.5,1,2,3` writes `out/samples/`.
