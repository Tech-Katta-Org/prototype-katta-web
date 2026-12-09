# Reel: "One number, wrong counts" (Design a URL shortener)

A 29.4-second vertical reel (1080x1920, 30 fps) for Instagram, YouTube Shorts and LinkedIn: why a URL shortener answers
with 302 and not 301 (a 301 is remembered by the browser, so the second tap never reaches zot.to and is never counted).
The brief is `BRIEF.md`. It uses the same pipeline as `../networking-reel/` (a pure `seek(t)` page drawn by Playwright,
joined with ffmpeg). Accent: the Interview guides mint. Nothing here calls a voice service.

**Draft:** the draft used a stand-in voice, and `audio/` is not committed until the real voice is made. To rebuild
before then, make the stand-in first: `bash ../setup_standin.sh` once, then `../standin_voice.py` for this reel (guide
section 7.5), which writes `audio/reel.mp3` and `audio/reel.words.json`. When the real voice-over replaces it (same
words), rerun the steps below: every time in the scene is a word cue, so the picture follows the new voice.

```
BRIEF.md               what was asked for
scenes.json            the narration, the caption chunks (1-4 words each) and the beats (what is on screen when)
audio/reel.mp3         the voice-over (stand-in), 27.8 s; audio/reel.words.json has every word's start and end
render/
  scenes/reel.js       the whole reel; every time in it is a word cue from reel.words.json
  engine.js, kit.js    frame engine (seek, captions with word highlight from S.capFrom, safe-area audit) and icons
  common.css, fonts/   tech.katta.cc's dark theme, the mint accent, Instrument Sans and Geist Mono
  prep_data.js         builds render/data.js and timeline.json (words, caption chunks, frame count); shows
                       "three oh one" as 301 and "tech dot katta dot cc" as tech.katta.cc
  render.js            --png t1,t2 sample frames | --cover | --audit | --video [--jobs N] (parallel segments)
  compose.py           normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                   generated, not committed: url-shortener-reel.mp4, cover.png, contact-sheet.png
```

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and Playwright's Chromium (`NODE_PATH` must find `playwright`):

```sh
export NODE_PATH=$(npm root -g)
node render/prep_data.js
node render/render.js --audit          # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --video --jobs 2 # out/video-noaudio.mp4 (about 1 minute)
node render/render.js --cover          # out/cover.png (check the grid crop: ffmpeg -i out/cover.png -vf crop=1080:1350:0:285 out/cover-grid.png)
python3 render/compose.py              # out/url-shortener-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 3.3,7.4,11.2,19.5` writes `out/samples/`. If
the narration changes, edit `scenes.json` (captions) and the cues in `render/scenes/reel.js`.
