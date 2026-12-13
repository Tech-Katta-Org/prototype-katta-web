# Reel: "Did you just charge twice?" (Idempotency)

A vertical reel (1080x1920, 30 fps, about 45 s) for Instagram, YouTube Shorts and LinkedIn. It shows how an idempotency
key makes a retried payment safe: Sofia's phone and the payment server, a request lane and a reply lane, and under them
the server's keys table (`key | status | result`) with its `UNIQUE(key)` badge. It uses the template of
`../request-travels-reel/` (frame engine, kit, colours, fonts, caption pill, end card). `PREPRODUCTION.md` is the source of
truth (research, narration, scene table, colours); the words are in `scenes.json` (`narration`, used as written), the post
is in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), about 43.5 s of voice and 45.1 s
in all. Every picture is cued from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it. Never commit `audio/`.

The example is imagined (Sofia in New York pays $32.00 on Uber Eats); it uses no Uber Eats traffic numbers, so the
"Our own estimates" line is not shown.

```
scenes.json              narration, the caption chunks (1-4 words, hand-written), the hold after the voice
render/scenes/reel.js    the whole reel; every time in it is a word cue. Scenes follow PREPRODUCTION section 4:
                           hook          "Did you just charge twice?" over the dim picture, no caption
                           taps / through   a coral request reaches the server, the card ticks, "charged $32"
                           lost / retries   the reply snaps in the tunnel (white cross); a second request, a coral ghost charge, "$64?", then rewind
                           key / random / same   "Idempotency key"; the phone creates 7f3a9c; first request and retry carry the same tag
                           inserts / unique   step 1: the insert reaches the table, row "running", the UNIQUE(key) badge
                           works / fails  step 2: charge the card, save "paid $32"; the repeat's insert bounces off the badge (white cross on the insert)
                           saved / running   the saved result goes back to the phone ("Done"); or 409 "wait and retry" with a clock
                           Only one insert   two inserts race: one lands, the other bounces; "charged $32"
                           Keep keys      the row gets "expires in 24 h"
                           end card       tech.katta.cc, "Idempotency", link in bio, the picture almost gone behind
  engine.js, kit.js      frame engine (captions with word highlight, audit, lint) and drawing helpers (the template's; its globe is switched off here)
  common.css, fonts/     tech.katta.cc's dark theme and colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover | --audit | --lint | --video [--jobs 3]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: idempotency-reel.mp4, cover.png, contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated and not committed.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find
`playwright` or `playwright-core`; `CHROME_PATH` can point at an installed Chrome):

```sh
python3 ../standin_voice.py . --id reel   # the stand-in voice (use the venv python from ../setup_standin.sh)
node render/prep_data.js
node render/render.js --audit             # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --video --jobs 3    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png
python3 render/compose.py                 # out/idempotency-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 19.7,27.7` writes `out/samples/`.

## Notes

- Colours follow the globe palette: periwinkle shapes on deep indigo, light lilac only for the key chip and the UNIQUE badge,
  coral only for the moving request and the double charge, white for the answer and the good state, grey for waiting.
  A failure is a snapped line plus a white cross (on the insert, not on the server, for a repeat).
- The keys table is Geist Mono at 40 px (headers) and 52 px (the row), so it reads on a phone.
- The top line is the amount or the current step; the small grey line under it names each spoken fact as it is said.
