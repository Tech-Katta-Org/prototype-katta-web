# Reel: "Add one node, 80% of keys move" (Consistent hashing)

A 33-second vertical reel (1080x1920, 30 fps) for Instagram, YouTube Shorts and LinkedIn, in the step format: one idea
in full. Uber Eats' Virginia cache has four Redis nodes and 40 million keys; with `hash % N`, adding a fifth node moves
80% of the keys (32 million), which is 40,000 misses a second against a database that takes 20,000; on a hash ring only
the new node's arc moves (a fifth: 8 million keys, 10,000 misses a second) and the database can take it. The close is
the question "how many keys move, and can the database take their misses?". The numbers are the article's own
estimates, not Uber's, and the reel says so on screen. It points to the paid lesson, so the end card says "THE FULL
LESSON". Accent: the Concepts lilac; the cache nodes are peach (the site's cache colour). It uses the same pipeline as
`../networking-reel/` (a pure `seek(t)` page drawn by Playwright, joined with ffmpeg). Nothing here calls a voice service.

**Draft:** the draft uses a stand-in voice, and `audio/` is not committed until the real voice is made. To rebuild
before then, make the stand-in first: `bash ../setup_standin.sh` once (it creates `../.venv` and `../models`), then
`../.venv/bin/python ../standin_voice.py . --id reel` (guide section 7.5), which writes `audio/reel.mp3` and
`audio/reel.words.json`. When the real voice-over replaces it (same words), rerun the steps below: every time in the
scene is a word cue, so the picture follows the new voice. If the captions in `scenes.json` stop matching the words,
`prep_data.js` stops and says which caption.

```
POST.md                the Instagram post kit (caption, hashtags, alt text, first comment)
scenes.json            the narration, the caption chunks (1-4 shown words each) and the beats (what is on screen when)
audio/reel.mp3         the voice-over (stand-in), 31.1 s; audio/reel.words.json has every word's start and end
render/
  scenes/steps.js      the whole reel (the default scene); every time in it is a word cue from reel.words.json
  engine.js, kit.js    frame engine (seek, safe-area audit) and icons
  common.css, fonts/   tech.katta.cc's dark theme, the Concepts lilac, Instrument Sans and Geist Mono
  prep_data.js         builds render/data.js and timeline.json; shows "eighty percent" as 80%, "five p m" as 5 pm,
                       "forty thousand" as 40,000, "thirty two million" as 32 million (and the other number groups in
                       GROUPS) and "tech dot katta dot cc" as tech.katta.cc; scene cues use the shown form, e.g. cue('40,000')
  render.js            --png t1,t2 sample frames | --cover | --audit | --video [--jobs N] (fails on any ffmpeg error)
  compose.py           normalises the voice (-14 LUFS, true peak -2.5 dBTP before AAC), muxes, writes the contact sheet
out/                   generated, not committed: consistent-hashing-reel.mp4, cover.png, contact-sheet.png
```

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and Playwright's Chromium (`NODE_PATH` must find `playwright`):

```sh
export NODE_PATH=$(npm root -g)
node render/prep_data.js
node render/render.js --audit          # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --video --jobs 2 # out/video-noaudio.mp4 (about 1 minute)
node render/render.js --cover          # out/cover.png (check the grid crop: ffmpeg -i out/cover.png -vf crop=1080:1350:0:285 out/cover-grid.png)
python3 render/compose.py              # out/consistent-hashing-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4,11.5,22.5` writes `out/samples/`. If the
narration changes, edit `scenes.json` (captions) and the cues in `render/scenes/steps.js`.
