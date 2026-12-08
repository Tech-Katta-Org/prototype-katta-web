# Video: Discord's message store

The narrated video for the case study `real-systems/discord-messages`, at 1920×1080 and 30 fps, with 11 chapters
(about 7 minutes 20 seconds with the draft voice). It was made the way tech-katta-context `08-VIDEOS-AND-REELS.md`
describes, from a copy of `../networking-essentials/`.

```
scenes.json            the chapters: id, heading, narration (what the voice says), visuals (what the screen shows)
audio/                 not committed: <id>.mp3 (the voice-over, one clip per chapter) and <id>.words.json (each
                       word's start and end, in seconds; every caption and visual cue is timed from these)
render/                the code that draws and renders the video
  scenes/<id>.js       one chapter: its panels and when each appears (cued from words)
  engine.js, kit.js    the timeline engine (seek(t) draws the frame at time t) and the shared panels and tweens
  common.css, fonts/   the look: tech.katta.cc's dark pastel theme, the Real systems rose, the site's fonts
  index.html           the page Playwright opens, one chapter at a time (?scene=<id>)
  prep_data.js         builds render/data.js and render/timeline.json: scenes, words, caption cues and the figures
  render.js            renders a chapter to out/scenes/<id>.mp4, or sample frames (--png t1,t2…)
  compose.py           joins the chapters (0.4 s cross-fades), mixes and normalises the audio (−16 LUFS),
                       writes out/discord-messages.mp4, the .srt, frames every 20 s and the contact sheet
  lint.js              lists which panels are on screen over time, to catch overlaps and empty frames
  figtest.js           draws a figure from render/src/figs.json at given times, to look at it before using it
```

## Voice

The draft was made with the stand-in voice (`../standin_voice.py`, see the guide's section 7.5), so `audio/` and
`render/timeline.json` are not committed. For the real voice, generate one clip per chapter from the `narration` in
`scenes.json` (exactly the same words) with its `.words.json`, then rebuild. Every cue in `render/scenes/` is a
phrase, never a fixed second, so the picture follows the new timing.

## Rebuild

From this folder, with Node, Python 3, ffmpeg and Playwright's Chromium:

```sh
mkdir -p render/src
cp ../../../frontend/site3d-figs/real-systems--discord-messages.json render/src/figs.json   # after npm run build:site3d, with the module in READY_MODULES
node render/prep_data.js
node render/render.js --all      # each chapter to out/scenes/ (4 at a time; --jobs N to change)
python3 render/compose.py        # (only if render.js finished without "failed chapters") out/discord-messages.mp4, .srt, out/check/, out/contact-sheet.png
```

`out/`, `render/data.js`, `render/timeline.json` and `render/src/` are generated and not committed.

To check a chapter while changing it, use `node render/render.js <id> --png 3,10,20`: it writes those moments as
PNGs to `out/samples/`. Look at them, and at `out/contact-sheet.png` after a full build, before sharing a video.
