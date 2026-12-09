# Video: Numbers to know: sizing Uber Eats' dinner peak on one machine

The narrated video for the Concepts lesson "Numbers to know" (article `numbers-to-know`, issue #79). It has 10 chapters
(an opening, eight numbered chapters, a recap), about 7,500 characters of narration, at 1920×1080 and 30 fps. It
currently has a stand-in voice (Kokoro, `../standin_voice.py`), so `audio/` is not committed; guide section 7.5
explains how to swap in the real voice. It was made the way context `08-VIDEOS-AND-REELS.md` describes; follow that
file for a new video. The folder started as a copy of `../database-indexing/`.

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
                       writes out/numbers-to-know.mp4, the .srt, frames every 20 s and the contact sheet
  lint.js              lists which panels are on screen over time, to catch overlaps and empty frames
```

The chapters: `s00-open` (the Friday peak and the question), `s01-peak` (can dinner run on one machine), `s02-latency`
(how long things take), `s03-machine` (what one machine holds today), `s04-database` (what one primary takes),
`s05-cache` (the cache in front), `s06-app` (app servers and load balancers), `s07-writes` (queues and logs),
`s08-decide` (using the numbers without over-building, and the nines) and `s09-recap`. The example system is Uber Eats,
and the opening says once that the numbers and design are our own estimates, not Uber's. The article's figures are
`nm-peak`, `nm-latency`, `nm-old-new`, `nm-machine`, `nm-fit`, `nm-db-read`, `nm-db-load`, `nm-cache`, `nm-app`,
`nm-log`, `nm-decide` and `nm-nines`.

The accent is the Concepts lilac. The caption builder (`prep_data.js`, `grouping()`) writes spoken numbers as digits
and units, for example "three hundred fifty thousand" as 350,000, "a tenth of a millisecond" as 0.1 ms, "gibibytes"
as GiB, "megabytes a second" as MB/s, "ninety-nine point nine per cent" as 99.9% and "S S D" as SSD, and never splits
one across two captions.

## Stand-in voice

`audio/` holds the stand-in voice and is not committed (`.gitignore`). Make it from the repo's `tools/video/` folder:

```sh
bash setup_standin.sh                                   # once per machine: a venv with Kokoro and its models
.venv/bin/python standin_voice.py numbers-to-know       # writes audio/<id>.mp3, <id>.words.json and STANDIN.txt
```

The narration is final once the stand-in is made: the real clips must say exactly the same words. Once the real voice
is made, its clips are committed here (1 credit a character, about 7,500 in all), `STANDIN.txt` is deleted and the
`audio/` line in `.gitignore` is removed, so the video can be rebuilt without paying again.

## Rebuild

From this folder, with Node, Python 3, ffmpeg and Playwright's Chromium:

```sh
mkdir -p render/src
cp ../../../frontend/site3d-figs/<section>--numbers-to-know.json render/src/figs.json   # after npm run build:site3d (the Concepts figures; until they exist, render/src/figs.json is {})
NODE_PATH=$(npm root -g) node render/prep_data.js
NODE_PATH=$(npm root -g) node render/render.js --all --jobs 2   # each chapter to out/scenes/
python3 render/compose.py        # (run it only if render.js finished without "failed chapters") out/numbers-to-know.mp4, .srt, out/check/, out/contact-sheet.png
```

`out/`, `render/data.js`, `render/timeline.json` and `render/src/` are generated and not committed.

To check a chapter while changing it, use `node render/render.js <id> --png 3,10,20`: it writes those moments as
PNGs to `out/samples/`. Look at them, and at `out/contact-sheet.png` after a full build, before sharing a video.
