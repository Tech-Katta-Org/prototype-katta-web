# Reel: "Your cache took down your database" (Caching), v3 attention

A vertical reel (1080x1920, 30 fps, 33.1 s with the stand-in voice) for Instagram, YouTube Shorts and LinkedIn. Frame 0 already
shows a big database cracking under a flood of coral request dots with the huge text "Your cache did this.". A whip pan to 7 PM,
10,000 phones, one menu card, Redis catching every request in 1 ms; the copy's TTL runs out (0:03 to 0:00) and shatters, 5,000
requests fall through the empty Redis box, the database floods, cracks and gets a white cross. A hard cut to calm: THE FIX, one
lone request rebuilds the copy while a grey queue waits, then a white burst; "1" next to a struck-out 5,000; the price flips
$14 to $16 and the cached copy is deleted, not overwritten; the save prompt; the end card (tech.katta.cc, Caching, link in bio).
`PREPRODUCTION.md` (v3) is the source of truth; the words are in `scenes.json`, the post in `POST.md`.
It uses the frame engine, kit, colours, fonts and caption pill of `../idempotency-reel/` and `../retries-reel/` (globe switched off).

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), 30.5 s of voice. Every picture is cued
from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it. Never commit `audio/`. "Our own estimates, not
Uber's." is shown once, while the Uber Eats menu is on screen.

```
scenes.json              narration, "display" ("ten thousand" -> "10,000", ...), caption chunks, hold after the voice (2.6 s)
render/scenes/reel.js    the whole reel, one SVG per frame; times are word cues
                           0-2.2 s   hook: cracking database, coral flood, "Your cache did this."
                           whip      7 PM clock; 10,000 phones; one menu card; Redis + "1 ms"; TTL timer + shatter
                           "Five"    5,000 counts up and falls through; the database floods, cracks, white cross, shake
                           "The fix" hard cut; one request rebuilds (lock), grey queue "waiting", white burst
                           whip      1 vs struck-out 5,000; whip: price flip, delete, struck overwrite arrow; save prompt; end card
  engine.js, kit.js      frame engine (captions, audit, lint) and drawing helpers (the template's)
  common.css, fonts/     colour scheme (globe palette only)
out/                     generated, not committed: caching-reel.mp4, cover.png, contact-sheet.png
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
python3 render/compose.py                 # out/caching-reel.mp4 (-14 LUFS) and out/contact-sheet.png
```

To check a moment: `node render/render.js --png 0,0.5,1,2,3` writes `out/samples/`.
