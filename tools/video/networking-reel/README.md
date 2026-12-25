# Reel: "Four round trips" (Networking for system design)

A 36-second vertical reel (1080x1920, 30 fps) for Instagram and YouTube Shorts. The brief is `BRIEF.md`. It uses the same
pipeline as `../networking-essentials/` (a pure `seek(t)` page drawn by Playwright, joined with ffmpeg), cut down to one
scene. Nothing here calls a voice service: the voice-over is already in `audio/`.

Its drawing `nw-keepalive` is removed from `frontend/src/figs`; commit `660b080` is the last one with it.

```
BRIEF.md               what was asked for
scenes.json            the narration, the caption chunks (1-4 words each) and the beats (what is on screen when)
audio/reel.mp3         the voice-over (voice "Ava"), 34.4 s; audio/reel.words.json has every word's start and end
render/
  scenes/reel.js       the whole reel; every time in it is a word cue from reel.words.json
  engine.js, kit.js    frame engine (seek, captions with word highlight, safe-area audit) and icons
  common.css, fonts/   tech.katta.cc's dark theme, the Concepts lilac, Instrument Sans and Geist Mono
  prep_data.js         builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js            --png t1,t2 sample frames | --cover | --audit | --video (4 browsers in parallel segments)
  compose.py           normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                   generated, not committed: networking-reel.mp4, cover.png, contact-sheet.png
```

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and Playwright's Chromium (`NODE_PATH` must find `playwright`):

```sh
node render/prep_data.js
node render/render.js --audit     # every visible text inside x 60-1020, y 250-1480 and >= 40 px (a few transition frames may be listed)
node render/render.js --video     # out/video-noaudio.mp4 (about 1 minute)
node render/render.js --cover     # out/cover.png
python3 render/compose.py         # out/networking-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`. If the narration
changes, edit `scenes.json` (captions) and the cues in `render/scenes/reel.js`.
