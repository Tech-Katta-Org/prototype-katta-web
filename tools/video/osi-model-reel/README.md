# Reel: "Seven layers, one tap" (OSI model)

A vertical reel (1080x1920, 30 fps, about 50 s) for Instagram, YouTube Shorts and LinkedIn: one tap goes down the seven
OSI layers and each layer adds a real header to the packet. It uses the template of `../request-travels-reel/` (frame
engine, kit, colours, fonts, caption pill, end card) with one central picture that stays on screen the whole reel. The
research, the words, the scene table and the colours are in `PREPRODUCTION.md` (the source of truth); the words are in
`scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), about 48.4 s of voice and 50 s
in all. Every picture is cued from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it.
Never commit `audio/`.

The picture: the layer stack on the left (rows 7 to 1, each with its name; a one-line job appears when it is lit) and
the packet on the right, drawn bottom-up as it is built: HTTP (`GET /menu`, `Host: ubereats.example`), a TLS frame with a lock around it
(the request turns to dim hex), TCP (`port 443`, pieces `seq 1, 2, 3`; piece 2 drops in coral and a white copy is
re-sent), IP (`to 203.0.113.10`, pinned "unchanged end to end"), Wi-Fi (`to MAC 3c:22:fb:01`, flipping to
`7a:10:e4:9c` at the router hop while IP stays still). At layer 1 the packet shrinks into Sofia's phone and radio
waves leave it. At the payoff the stack keeps rows 7 and 4, and two cards show what an L4 balancer reads
(`203.0.113.10 : 443`, lock closed) and what an L7 one reads after it decrypts (`GET /menu`, then "menu service").
Only documentation IPs and a made-up MAC are used; there are no traffic numbers, so no "own estimates" line.

```
scenes.json              narration, "display" (spoken numbers shown as figures: "four forty-three," -> "443,"),
                         the caption chunks (1-4 words, hand-written), the hold after the voice
render/scenes/reel.js    the whole reel; every time in it is a word cue. Beats: hook, "7 -> 1", layers 7 to 1 with the
                         header "Layer n . Name", radio waves, "L4 vs L7" cards, end card ("OSI model")
  engine.js, kit.js      frame engine (captions with word highlight, audit, lint) and drawing helpers (the template's; its globe is switched off here)
  common.css, fonts/     tech.katta.cc's dark theme and the guide's colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: osi-model-reel.mp4, cover.png, contact-sheet.png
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
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png
python3 render/compose.py                 # out/osi-model-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 19,33` writes `out/samples/`.

## Notes

- Header blocks are one periwinkle family, lighter = higher layer (HTTP, TLS, TCP, IP, Wi-Fi); the two lightest use dark
  text because white on them is too faint to read.
- Coral is only the lost piece; white is the re-sent piece, the "unchanged" pin and the unlocked L7 card.
- The hex after "TLS encrypts" is random-looking but seeded by the frame, so a re-render gives the same picture.
- Layer 5 is shown as "barely a layer", then "TLS + app" once the voice says who handles it (PREPRODUCTION.md section 1).
