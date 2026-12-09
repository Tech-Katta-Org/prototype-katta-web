# Reel: "Dinner fits on one" (Numbers to know)

A 39.6-second vertical reel (1080x1920, 30 fps) for Instagram, YouTube Shorts and LinkedIn, in the step format: one idea
in full (will dinner fit on one machine? do the arithmetic before you shard). Hook "You sharded the database ten ways.
Dinner fits on one.", then five steps: the peak's rates (50 orders to 350,000 link opens a second), one machine today
(192 vCPUs, 768 GiB), one database primary (tens of thousands of queries a second) against a few hundred writes, one
cache node (about a million requests a second) against 350,000 link opens, and the verdict (the orders data, its database and the cache each fit on one machine; app servers are stateless, so add more). Every number is from the
article `concepts/numbers-to-know`. "Our own estimates, not Uber's." is on screen in the hook. It points to the paid
lesson, so the end card says "THE FULL LESSON". The brief is `BRIEF.md`. Accent: the Concepts lilac. It uses the same
pipeline as `../networking-reel/` (a pure `seek(t)` page drawn by Playwright, joined with ffmpeg). Nothing here calls
a voice service.

**Draft:** the draft uses a stand-in voice, and `audio/` is not committed until the real voice is made. To rebuild
before then, make the stand-in first: `bash ../setup_standin.sh` once (it creates `../.venv` and `../models`), then
`../.venv/bin/python ../standin_voice.py . --id reel` (guide section 7.5), which writes `audio/reel.mp3` and
`audio/reel.words.json`. When the real voice-over replaces it (same words), rerun the steps below: every time in the
scene is a word cue, so the picture follows the new voice. If the captions in `scenes.json` stop matching the words,
`prep_data.js` stops and says which caption.

```
BRIEF.md               what was asked for
POST.md                the Instagram post kit (caption, hashtags, alt text, first comment)
scenes.json            the narration, the caption chunks (1-4 shown words each) and the beats (what is on screen when)
audio/reel.mp3         the voice-over (stand-in), 38.0 s; audio/reel.words.json has every word's start and end
render/
  scenes/steps.js      the whole reel (the default scene); every time in it is a word cue from reel.words.json
  engine.js, kit.js    frame engine (seek, safe-area audit) and icons
  common.css, fonts/   tech.katta.cc's dark theme, the Concepts lilac, Instrument Sans and Geist Mono
  prep_data.js         builds render/data.js and timeline.json; shows "fifty" as 50, "three hundred fifty thousand" as
                       350,000, "one hundred ninety two" as 192, "gibibytes" as GiB and "tech dot katta dot cc" as tech.katta.cc
  render.js            --png t1,t2 sample frames | --cover | --audit | --video [--jobs N] (fails on any ffmpeg error)
  compose.py           normalises the voice (-14 LUFS, true peak -2.5 dBTP before AAC), muxes, writes the contact sheet
out/                   generated, not committed: numbers-to-know-reel.mp4, cover.png, contact-sheet.png
```

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and Playwright's Chromium (`NODE_PATH` must find `playwright`):

```sh
export NODE_PATH=$(npm root -g)
node render/prep_data.js
node render/render.js --audit          # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --video --jobs 2 # out/video-noaudio.mp4 (about 1 minute)
node render/render.js --cover          # out/cover.png (check the grid crop: ffmpeg -i out/cover.png -vf crop=1080:1350:0:285 out/cover-grid.png)
python3 render/compose.py              # out/numbers-to-know-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4,11.5,22.5` writes `out/samples/`. If the
narration changes, edit `scenes.json` (captions) and the cues in `render/scenes/steps.js`.
