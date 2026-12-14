# Reel: "1 tap, 64 requests" (Timeouts and retries), v3 attention

A vertical reel (1080x1920, 30 fps, 33.0 s with the stand-in voice) for Instagram, YouTube Shorts and LinkedIn. Frame 1 already
shows the problem moving: Sofia's big phone with a finger tap on "Track order", a coral counter racing to 64 beside it and the
huge text "1 tap. 64 requests.". Then the phone shrinks to the top of a call chain (API, orders, restaurants); every beat puts
one huge word in the top slot (4, 16, 64 slam in while the dots between the pills split into four); the restaurants pill floods
and cracks; a hard cut to "THE FIX"; the x3 stamps fly off API and orders and 64 drops to 4; timer bars 1 s, 2 s, 4 s; a clump
of retry dots scatters (jitter); "400 bad request" gets a white cross; the save prompt; the end card.
`PREPRODUCTION.md` (v3) is the source of truth; the words are in `scenes.json`, the post in `POST.md`.
It uses the frame engine, kit, colours, fonts and caption pill of `../idempotency-reel/` (the v3 pilot), with its globe switched off.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), 30.4 s of voice. Every picture is cued
from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it. Never commit `audio/`. The numbers are
arithmetic (three layers, each one try plus three retries: 4 x 4 x 4 = 64), not traffic, so no "Our own estimates" line is shown.

```
scenes.json              narration (as in PREPRODUCTION.md), "display" ("sixty-four" -> "64"), caption chunks, hold after the voice (2.6 s)
render/scenes/reel.js    the whole reel, one SVG per frame; times are word cues
                           0-2.6 s     hook: tap, counter 1 -> 64, flying coral dots, "1 tap. 64 requests."
                           "Sofia"     phone shrinks to the top; TRACK ORDER; "1 CALL" per layer as API, orders, restaurants drop in
                           "slows"     restaurants turns coral, wobbles, a clock ticks; "times out"; x3 stamps slam on every pill
                           "Four"      4 / 16 / 64 in the top slot, 4 / 16 / 64 dots split between the pills (shake + zoom punch)
                           "drowning"  restaurants floods coral, cracks (white cross), screen shake
                           "The fix"   hard cut, huge THE FIX; chain returns, x3 flies off API and orders, 64 -> 4 (white)
                           "Back off"  clock, then bars 1 s / 2 s / 4 s; "jitter": a clump of dots bursts across a timeline
                           "bad request"  400 chip, struck retry arrow, restaurants recovers (white tick); save prompt; end card
  engine.js, kit.js      frame engine (captions, audit, lint) and drawing helpers (the template's)
  common.css, fonts/     colour scheme (globe palette only: periwinkle on indigo, coral for pain, white for the fix, lilac accent)
out/                     generated, not committed: retries-reel.mp4, cover.png, contact-sheet.png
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
python3 render/compose.py                 # out/retries-reel.mp4 (-14 LUFS) and out/contact-sheet.png
```

To check a moment: `node render/render.js --png 0,0.5,1,2,3` writes `out/samples/`.
