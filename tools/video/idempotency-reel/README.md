# Reel: "Charged twice for one order" (Idempotency), v3 attention pilot

A vertical reel (1080x1920, 30 fps, 33.2 s with the stand-in voice) for Instagram, YouTube Shorts and LinkedIn. Frame 1 already
shows the problem: Sofia's phone buzzing with two bank notifications, "Uber Eats -$32.00" twice (the second in coral), under the
huge text "Charged twice." Then the story: the charge goes through, the reply is lost, the app retries, $32 jumps to $64; the fix is
one key per tap (`key 7f3a`), the server answers "SEEN", sends back the first receipt, and a UNIQUE slot lets only one of two
simultaneous retries win. `PREPRODUCTION.md` (v3) is the source of truth; the words are in `scenes.json`, the post in `POST.md`.
It uses the template of `../request-travels-reel/` (frame engine, kit, colours, fonts, caption pill), with its globe switched off.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), 30.6 s of voice. Every picture is cued from a
spoken word (`S.cue('...')`), so swapping in the real clip re-times it. Never commit `audio/`.

The example is imagined (Sofia pays $32.00 on Uber Eats); no Uber Eats traffic numbers appear, so no "Our own estimates" line.

```
scenes.json              narration, caption chunks (1-4 words), hold after the voice (2.6 s)
render/scenes/reel.js    the whole reel, one SVG per frame. Camera: whip pans between the phone, the lane and the server.
                           0-2.1 s     buzzing lock screen, two charges, "Charged twice."; zoom and a coral x2 stamp on "twice"
                           "Sofia"     cut to the Pay button, finger tap and ripple, TAP PAY; "subway tunnel": the tunnel arches rush in
                           "goes through" a white tick flies in, counter $32.00; "reply ... lost": the reply line snaps, cross, huge LOST
                           "retries"   spinner "Retrying...", a second request, a coral tick slams in, $32 jumps to $64 (shake)
                           "The fix"   hard cut to calm, huge THE FIX; the key chip pops on the Pay tap, a copy flies to the server
                           "server"    scan line, SEEN stamp; DON'T CHARGE, the ghost second charge is crossed out; the receipt rides back
                           "Store keys" stored chips drop in, UNIQUE slot; two retries race, one slots in, the other bounces; ONLY ONE WINS
                           closing     ONE TAP / ONE KEY / ONE CHARGE, the save prompt with a bookmark, then the end card
  engine.js, kit.js      frame engine (captions, audit, lint) and drawing helpers (the template's)
  common.css, fonts/     colour scheme (the globe's palette only: periwinkle on indigo, coral for pain, white for the fix, lilac accent)
out/                     generated, not committed: idempotency-reel.mp4, cover.png, contact-sheet.png
```

## Rebuild

From this folder (`NODE_PATH` must find `playwright`):

```sh
../.venv/bin/python ../standin_voice.py . --id reel   # the stand-in voice
node render/prep_data.js
node render/render.js --audit             # text inside x 60-1020, y 250-1480, >= 40 px (the reel's own text is >= 56 px)
node render/render.js --lint              # which scene is on screen over time
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png
python3 render/compose.py                 # out/idempotency-reel.mp4 (-14 LUFS) and out/contact-sheet.png
```

To check a moment: `node render/render.js --png 0,0.5,1,2,3` writes `out/samples/`.
