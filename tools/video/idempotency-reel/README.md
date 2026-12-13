# Reel: "Tap Pay once, charged twice?" (Idempotency)

A vertical reel (1080x1920, 30 fps) for Instagram, YouTube Shorts and LinkedIn, one idea from the idempotency lesson:
a retry must not charge twice, so the payment carries a unique key and the server returns the saved result for a key it
has seen. It uses the template of `../request-travels-reel/` (frame engine, kit, colours, fonts, caption pill, end card)
with one central picture that stays on screen the whole reel. The words are in `scenes.json` (`narration`, used as
written), the post is in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), about 28.6 s of voice and
30.2 s in all. Every picture is cued from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it.
Never commit `audio/`.

The example is imagined: Sofia in New York pays $32.00 on Uber Eats. The line "Our own estimates, not Uber's." is on
screen from the moment Uber Eats is named to the end card.

```
scenes.json              narration, "display" (spoken numbers shown as figures: "thirty-two dollar" -> "$32"),
                         the caption chunks (1-4 words, hand-written), the hold after the voice
render/scenes/reel.js    the whole reel; every time in it is a word cue. The picture: Sofia's phone (Pay $32.00) on the left,
                         the payment server on the right, a request lane and a reply lane, a big running total above. Beat by beat:
                           hook       "Tap Pay once, get charged twice?"                   big white hook over the resting picture, no caption
                           tap        "Sofia taps Pay on Uber Eats in the subway."         the button dips, a coral request travels to the server
                           charged    "The payment goes through,"                          the total counts $0 -> $32, a white tick
                           lost       "but the reply is lost in a tunnel."                 the white reply leaves, the line snaps, white cross, "tunnel"
                           retry      "Her app tries again."                               a second coral request goes out
                           $64        "Without a guard, that's a second $32 charge."       the total jumps to $64 in coral, a second coral tick
                           rewind     "So the app sends a unique key with the payment."    the total rewinds to $32; the request carries the tag "key 7f3a"
                           save       "The server saves the key with the result."          a table "saved keys" gets the row "7f3a -> paid $32"
                           repeat     "Same key again?"                                    a second request with the same tag; the row lights up
                           saved      "It returns the saved result. No new charge."        a white saved reply reaches the phone ("Done"); the total stays $32
                           payoff     "Retry all you like: one key, one charge."           the big text "One key, one charge."
                           end card   "The full lesson is at tech dot katta dot cc."       wordmark, tech.katta.cc, "Idempotency", link in bio, picture dimmed behind
  engine.js, kit.js      frame engine (captions with word highlight, audit, lint) and drawing helpers (the template's; its globe is switched off here)
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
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
python3 ../standin_voice.py . --id reel   # the stand-in voice
node render/prep_data.js
node render/render.js --audit             # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --video --jobs 3    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png
python3 render/compose.py                 # out/idempotency-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 7.6,11.9` writes `out/samples/`.

## Notes

- Colours follow the globe palette: periwinkle shapes on deep indigo, coral only for the moving request and the problem
  ($64 and its tick), white for replies and the good state, grey for waiting. A failure is a snapped line plus a white cross.
- The key tag floats over the middle of the request lane (clamped), so it never covers the phone or the server.
