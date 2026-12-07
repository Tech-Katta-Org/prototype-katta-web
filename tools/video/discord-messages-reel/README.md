# Reel: "One query, not thousands" (Discord's message store)

A 34-second vertical reel (1080x1920, 30 fps) for Instagram and YouTube Shorts, from the case study
`real-systems/discord-messages`. It uses the same pipeline as `../discord-messages/` (a pure `seek(t)` page drawn by
Playwright, joined with ffmpeg), cut down to one scene. Nothing here calls a voice service.

```
scenes.json            the narration, the caption chunks (1-4 words each) and the beats (what is on screen when)
audio/                 not committed: reel.mp3 (the voice-over) and reel.words.json (every word's start and end)
render/
  scenes/reel.js       the whole reel; every time in it is a word cue from reel.words.json
  engine.js, kit.js    frame engine (seek, captions with word highlight, safe-area audit) and icons
  common.css, fonts/   tech.katta.cc's dark theme, the Real systems rose, Instrument Sans and Geist Mono
  prep_data.js         builds render/data.js and render/timeline.json (words, caption chunks, frame count)
  render.js            --png t1,t2 sample frames | --cover | --audit | --video (4 browsers in parallel segments)
  compose.py           normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                   generated, not committed: discord-messages-reel.mp4, cover.png, contact-sheet.png
```

## Voice

The draft was made with the stand-in voice (`../standin_voice.py --id reel`, see the guide's section 7.5), so
`audio/` is not committed. For the real voice, generate `audio/reel.mp3` and `audio/reel.words.json` from the
`narration` in `scenes.json` (same words), then rebuild. Every cue in `render/scenes/reel.js` is a phrase, so the
picture follows the new timing.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and Playwright's Chromium (`NODE_PATH` must find `playwright`):

```sh
node render/prep_data.js
node render/render.js --audit     # every visible text inside x 60-1020, y 250-1480 and >= 40 px (a few transition frames may be listed)
node render/render.js --video     # out/video-noaudio.mp4 (about 1 minute)
node render/render.js --cover     # out/cover.png
python3 render/compose.py         # out/discord-messages-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`. If the narration
changes, edit `scenes.json` (captions) and the cues in `render/scenes/reel.js`.
