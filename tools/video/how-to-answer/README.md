# Video: How to answer a system design question

The narrated video for `interview-questions/how-to-answer`. It runs 7:52 at 1920×1080 and 30 fps, with 10 chapters:
the opening (Amara's 45 minutes with Kenji, an engineer at Uber Eats), what Kenji is listening for, writing the promise
as a contract, tracing one order (Priya's order 9101, ridden by Leo), a sum where the trace has to choose, three
chapters of pushing on the design (more; broken and racing; far), checkpoints and settling the contract, and the
recap. The whole video follows one interview: design order tracking for Uber Eats. It was made the way
tech-katta-context `08-VIDEOS-AND-REELS.md` describes, from a copy of `../redis`, in the Interview Questions pastel
(mint).

**The voice is a stand-in for now** (`audio/STANDIN.txt` lists the clips). The narration in `scenes.json` is final;
when credits exist, generate the real clips once (08 section 7.5), save them over the stand-ins, delete
`STANDIN.txt`, and rebuild. Until then, don't commit `audio/`.

```
scenes.json            the chapters: id, heading, narration (what the voice says), visuals (what the screen shows)
audio/<id>.mp3         the voice-over, one clip per chapter (stand-in now; ElevenLabs voice "Ava", eleven_v4, later)
audio/<id>.words.json  each word's start and end, in seconds (every caption and visual cue is timed from these)
render/                the code that draws and renders the video
  scenes/<id>.js       one chapter: its panels and when each appears (cued from words; no fixed seconds)
  engine.js, kit.js    the timeline engine (seek(t) draws the frame at time t) and the shared panels and helpers;
                       K.steps() holds a figure's step while its caption shows
  common.css, fonts/   the look: tech.katta.cc's dark pastel theme, the Interview Questions mint, the site's fonts;
                       figure labels are drawn at 11 px so they read at 28 px or more on screen (figures use maxW 1640)
  index.html           the page Playwright opens, one chapter at a time (?scene=<id>)
  prep_data.js         builds render/data.js and render/timeline.json: scenes, words, caption cues and the figures
  render.js            renders a chapter to out/scenes/<id>.mp4, or sample frames (--png t1,t2…)
  compose.py           joins the chapters (0.4 s cross-fades), mixes and normalises the audio (−16 LUFS),
                       writes out/how-to-answer.mp4, out/how-to-answer.srt, frames every 20 s and the contact sheet
  lint.js              lists which panels are on screen over time, to catch overlaps and empty frames
  figtest.js           draws figures alone at given loop times
```

Figures used (from `frontend/src/figs/interview-questions/how-to-answer.jsx`): hta-method, hta-promise, hta-path,
hta-numbers, hta-push, hta-reconnect, hta-race, hta-regions, hta-checkpoint, hta-land, hta-notes. The recap steps
hta-notes from the voice ("A draft promise", "One sum, one decision", "Versions so a status", "And every clause
checked").

## Rebuild

From this folder, with Node, Python 3, ffmpeg and Playwright's Chromium:

```sh
mkdir -p render/src
cp ../../../frontend/site3d-figs/interview-questions--how-to-answer.json render/src/figs.json   # after npm run build:site3d
node render/prep_data.js
node render/render.js --all --jobs 2   # each chapter to out/scenes/
python3 render/compose.py              # (only if render.js finished without "failed chapters") out/how-to-answer.mp4,
                                       # .srt, out/check/, out/contact-sheet.png
```

`interview-questions--how-to-answer.json` exists once `interview-questions/how-to-answer` is in `READY_MODULES`
(`frontend/site3d/build-figs.mjs`).

`out/`, `render/data.js`, `render/timeline.json` and `render/src/` are generated and not committed.

To check a chapter while changing it, use `node render/render.js <id> --png 3,10,20`: it writes those moments as
PNGs to `out/samples/`. Look at them, and at `out/contact-sheet.png` after a full build, before sharing a video.
