# Video: Networking for system design

The narrated video for `concepts/networking-essentials`. It runs 8:53 at 1920×1080 and 30 fps, with 11 chapters. It
was made the way tech-katta-context `07-ARTICLES-AND-VIDEOS.md` describes; follow that file for a new video, and copy
this folder as the starting point.

The article no longer uses most of this video's drawings (`nw-tcp`, `nw-ws`, `lb-algos`, `cdn-edge` and the rest), and
they are removed from `frontend/src/figs`. To render it again, take the figures from commit `660b080`, the last one with them.

```
scenes.json            the chapters: id, heading, narration (what the voice says), visuals (what the screen shows)
audio/<id>.mp3         the voice-over, one clip per chapter (ElevenLabs, voice "Ava", eleven_v4)
audio/<id>.words.json  each word's start and end, in seconds (every caption and visual cue is timed from these)
render/                the code that draws and renders the video
  scenes/<id>.js       one chapter: its panels and when each appears (cued from words)
  engine.js, kit.js    the timeline engine (seek(t) draws the frame at time t) and the shared panels and tweens
  common.css, fonts/   the look: tech.katta.cc's dark pastel theme, the Concepts lilac, the site's fonts
  index.html           the page Playwright opens, one chapter at a time (?scene=<id>)
  prep_data.js         builds render/data.js: scenes, words, caption cues and the figures
  render.js            renders a chapter to out/scenes/<id>.mp4, or sample frames (--png t1,t2…)
  compose.py           joins the chapters (0.4 s cross-fades), mixes and normalises the audio (−16 LUFS),
                       writes out/networking-essentials.mp4, the .srt, frames every 20 s and the contact sheet
  lint.js              lists which panels are on screen over time, to catch overlaps and empty frames
```

The voice clips are kept here because they were paid for (1 ElevenLabs credit a character). With them, the video can
be rebuilt and changed without paying again.

## Rebuild

From this folder, with Node, Python 3, ffmpeg and Playwright's Chromium:

```sh
mkdir -p render/src
cp ../../../frontend/site3d-figs/concepts--networking-essentials.json render/src/figs.json   # after npm run build:site3d
node render/prep_data.js
node render/render.js --all      # each chapter to out/scenes/ (about 10 minutes, 4 at a time)
python3 render/compose.py        # (run it only if render.js finished without "failed chapters") out/networking-essentials.mp4, .srt, out/check/, out/contact-sheet.png
```

`out/`, `render/data.js` and `render/src/` are generated and not committed.

To check a chapter while changing it, use `node render/render.js <id> --png 3,10,20`: it writes those moments as
PNGs to `out/samples/`. Look at them, and at `out/contact-sheet.png` after a full build, before sharing a video.
