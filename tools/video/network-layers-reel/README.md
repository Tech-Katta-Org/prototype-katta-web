# Reel: "Four envelopes" (Networking layers)

A vertical reel (1080x1920, 30 fps) for Instagram, YouTube Shorts and LinkedIn: one idea from the networking-layers
lesson (HTTP, TCP, IP and Wi-Fi as four envelopes, and checking a failed order from the bottom). It reuses the
request-travels reel's engine, kit and colours; the central picture is Sofia's order card, not a globe. The words are in
`scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`). It is about 29.8 s of voice and
31.4 s with the hold; the real voice will be a little longer. Every picture is cued from a spoken word (`S.cue('...')`), so
swapping in the real clip re-times it. Never commit `audio/`.

```
scenes.json              the narration, the caption chunks (1-4 words, hand-written) and the hold after the voice
audio/reel.mp3           the voice-over (stand-in now); audio/reel.words.json has every word's start and end
render/
  scenes/reel.js         the whole reel; every time in it is a word cue. Beat by beat, with its words:
                           hook       "Your order leaves your phone inside four envelopes."  big hook over the bare order card; four dashed
                                                                                       ghost envelopes appear at "four"
                           Sofia      "Sofia taps Order on Uber Eats in New York."     phone, tap ring, price joins the card, tag, the
                                                                                       small note "Our own estimates, not Uber's."
                           HTTP       "HTTP writes the order."                          white box "POST /orders" wraps the card; counter 1 of 4
                           TCP        "TCP numbers the pieces ... gets sent again."     blue box, pieces 1-3; piece 2 is lost (white cross) and sent again (coral); 2 of 4
                           IP         "IP writes the server's address."                 box "to 203.0.113.10" (documentation address); server glyph; 3 of 4
                           Wi-Fi      "Wi-Fi carries it to her router."                 outer box "to her router"; a coral dot reaches the router; 4 of 4
                           fails      "When an order fails, guessing ... wastes hours." the line snaps (white cross), the stack goes grey, a grey outline hops between boxes
                           check      "So check from the bottom: network, address, port, then HTTP's reply."
                                                                                       boxes light from the outside in, a tick each, a big label per step
                           payoff     "Name the layer, and the bug has nowhere to hide." "Name the layer." big, all boxes lit
                           end card   "The full lesson is at tech dot katta dot cc."    wordmark, tech.katta.cc, "Networking layers", link in bio; the boxes unwrap to the bare card (the loop)
  engine.js, kit.js      frame engine (tracks, captions with word highlight, audit, lint) and drawing helpers; the engine's globe is kept switched off
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
  vendor/                d3-geo and topojson, only loaded because the engine expects them
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover | --audit | --lint | --video [--jobs 3]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: network-layers-reel.mp4, cover.png, contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated and not committed.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find
`playwright` or `playwright-core`; `CHROME_PATH` can point at an installed Chrome):

```sh
python3 ../standin_voice.py . --id reel   # the stand-in voice (the same call CI makes)
node render/prep_data.js
node render/render.js --audit             # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --video --jobs 3    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png
python3 render/compose.py                 # out/network-layers-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 6.8,13,21.4` writes `out/samples/`.

## Notes on the facts

- The four envelopes are the simplified four-layer view: HTTP (application), TCP (transport: numbering, resending),
  IP (addresses), Wi-Fi (the link to the router). "Check from the bottom" runs network, address, port, HTTP reply.
- Uber Eats is an imagined example. The screen says "Our own estimates, not Uber's." and the order (#4821, $24.90),
  Sofia in New York and the address 203.0.113.10 (a documentation address) are made up.
