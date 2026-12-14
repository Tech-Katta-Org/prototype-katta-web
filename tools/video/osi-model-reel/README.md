# Reel: "Your tap, 7 layers deep" (OSI model), v3 attention

A vertical reel (1080x1920, 30 fps, 31.4 s with the stand-in voice) for Instagram, YouTube Shorts and LinkedIn. Frame 0 already
shows a finger tapping a phone, seven glowing slabs bursting out of it and the huge text "Your tap, 7 layers deep.". Then one
full-width slab per layer with its huge number and one big fact chip, a column of the slabs already passed (7 to 1) at the left,
a full-screen radio-waves moment, the L4 / L7 split and the save prompt. `PREPRODUCTION.md` (v3) is the source of truth; the
words are in `scenes.json`, the post in `POST.md`. It uses the engine, kit, colours and fonts of `../idempotency-reel/`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), 28.8 s of voice. Every picture is cued
from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it. Never commit `audio/`.
No traffic numbers appear, so no "Our own estimates" line; the address and MAC are documentation / made-up values.

```
scenes.json              narration, display words (seven -> 7, four forty-three -> 443), caption chunks, hold after the voice (2.6 s)
render/scenes/reel.js    the whole reel, one SVG per frame
                           0-3.4 s     tap + ripple, seven slabs burst from the phone, sweeps of light on "seven" and "deep", second tap on "leaves"
                           "Seven"     the fan flies into the column; slab 7 slams in; GET /menu is typed into a chip
                           "Six" "five" slab 6.5 TLS; a padlock hovers, lifts, slams shut on "locks"; the text scrambles to coral hex
                           "Four"      slab 4 TCP; the hex chip splits into pieces 1 2 3 (they hop as "numbered"); :443 stamps on "port"
                           "Three"     slab 3 IP; the 203.0.113.10 label stamps on "server's"
                           "Two"       slab 2 Wi-Fi; the next-hop MAC 3c:22:fb:01 stamps on "next"
                           "One"       slab 1 physical; the bits chip; on "radio" the packet flies into the phone and rings fill the screen
                           "layer 4/7" L4 grey and locked sees only :443; L7's lock opens to GET /menu in white
                           closing     "Save this for your next system design." with a bookmark, then the end card (tech.katta.cc, OSI model, link in bio)
  engine.js, kit.js, common.css, fonts/   the shared frame engine and colour scheme (the globe's palette)
out/                     generated, not committed: osi-model-reel.mp4, cover.png (frame 0), contact-sheet.png
```

## Rebuild

From this folder (`NODE_PATH=$(npm root -g)` so `playwright` is found):

```sh
../.venv/bin/python ../standin_voice.py . --id reel   # the stand-in voice
node render/prep_data.js
node render/render.js --audit             # text inside x 60-1020, y 250-1480, >= 40 px
node render/render.js --lint              # which scene is on screen over time
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png (frame 0)
python3 render/compose.py                 # out/osi-model-reel.mp4 (-14 LUFS) and out/contact-sheet.png
```

To check a moment: `node render/render.js --png 0,0.5,1,2,3` writes `out/samples/`.
