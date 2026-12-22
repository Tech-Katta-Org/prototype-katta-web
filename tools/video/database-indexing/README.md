# Video: Database indexing: one order history among 400 million rows

The narrated video for the Concepts lesson on database indexing. The draft runs about 8:07 (about 9 minutes with the
final voice) at 1920×1080 and 30 fps, with 11 chapters, and uses a stand-in voice (Kokoro, `../standin_voice.py`); `audio/` is not committed until the real voice is
made (to rebuild before then, make the stand-in with `bash ../setup_standin.sh` and `../standin_voice.py`, guide
section 7.5). It was made the way context `08-VIDEOS-AND-REELS.md` describes; follow that file for a new video, and copy
this folder as the starting point.

```
scenes.json            the chapters: id, heading, narration (what the voice says), visuals (what the screen shows)
audio/<id>.mp3         the voice-over, one clip per chapter (stand-in for now; the real voice later)
audio/<id>.words.json  each word's start and end, in seconds (every caption and visual cue is timed from these)
render/                the code that draws and renders the video
  scenes/<id>.js       one chapter: its panels and when each appears (cued from words)
  engine.js, kit.js    the timeline engine (seek(t) draws the frame at time t) and the shared panels and tweens
  common.css, fonts/   the look: tech.katta.cc's dark pastel theme, the Concepts lilac, the site's fonts
  index.html           the page Playwright opens, one chapter at a time (?scene=<id>)
  prep_data.js         builds render/data.js: scenes, words, caption cues and the figures
  render.js            renders a chapter to out/scenes/<id>.mp4, or sample frames (--png t1,t2…)
  compose.py           joins the chapters (0.4 s cross-fades), mixes and normalises the audio (−16 LUFS),
                       writes out/database-indexing.mp4, the .srt, frames every 20 s and the contact sheet
  lint.js              lists which panels are on screen over time, to catch overlaps and empty frames
```

For now `audio/` holds the stand-in voice, made with `bash ../setup_standin.sh` then `../standin_voice.py`, and is
not committed. Once the real voice is made, its clips are committed here (they are paid for, 1 credit a character),
so the video can be rebuilt without paying again.

## Rebuild

From this folder, with Node, Python 3, ffmpeg and Playwright's Chromium:

```sh
mkdir -p render/src
cp ../../../frontend/site3d-figs/<section>--database-indexing.json render/src/figs.json   # after npm run build:site3d (the Concepts figures; until they exist, render/src/figs.json is {})
node render/prep_data.js
node render/render.js --all --jobs 2   # each chapter to out/scenes/
python3 render/compose.py        # (run it only if render.js finished without "failed chapters") out/database-indexing.mp4, .srt, out/check/, out/contact-sheet.png
```

`out/`, `render/data.js`, `render/timeline.json` and `render/src/` are generated and not committed.

To check a chapter while changing it, use `node render/render.js <id> --png 3,10,20`: it writes those moments as
PNGs to `out/samples/`. Look at them, and at `out/contact-sheet.png` after a full build, before sharing a video.
