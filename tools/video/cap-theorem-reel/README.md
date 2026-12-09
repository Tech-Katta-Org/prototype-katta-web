# Reel: "Say no, or be wrong" (CAP theorem: when two copies can't talk)

A 34-second vertical reel (1080x1920, 30 fps) for Instagram and YouTube Shorts, in the step format (guide section 9): a
progress header (STEP 01 OF 04 ... THE FIX, INTERVIEW TIP, SAVE THIS) with the risotto count as the running number, a big
headline and one mock-up per step, and a two-line sentence caption lit word by word. The article is paid, so it ends on
"The full lesson is at tech dot katta dot cc". The brief is `BRIEF.md`; the post kit is `POST.md`.

```
BRIEF.md               what was asked for
POST.md                caption, hashtags, alt text, first comment, link in bio
scenes.json            narration, caption chunks (1-4 words each) and beats (what is on screen when)
audio/reel.mp3         the voice-over; audio/reel.words.json has every word's start and end
audio/STANDIN.txt      present while the voice is the local stand-in (Kokoro); delete it when the real voice replaces it
render/
  scenes/steps.js      the whole reel (the default scene); every time in it is a word cue from reel.words.json
  engine.js, kit.js    frame engine (seek, safe-area audit) and icons
  common.css, fonts/   tech.katta.cc's dark theme, the Concepts lilac, Instrument Sans and Geist Mono
  prep_data.js         builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js            --png t1,t2 sample frames | --cover | --audit | --video [--jobs N]
  compose.py           normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                   generated, not committed: cap-theorem-reel.mp4, cover.png, contact-sheet.png
```

## Voice

The files in `audio/` are a **stand-in** voice (`tools/video/standin_voice.py`, guide section 7.5) and are **not
committed** (`audio/` is in `.gitignore`). The real voice must say exactly the narration in `scenes.json`. When
credits exist: save the real `reel.mp3` and `reel.words.json` over the stand-ins, delete `audio/STANDIN.txt`, remove
the `audio/` line from `.gitignore`, then rebuild and check again.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and Playwright's Chromium (`NODE_PATH` must find `playwright`):

```sh
node render/prep_data.js
node render/render.js --audit     # every visible text inside x 60-1020, y 250-1480 and >= 40 px (a few transition frames may be listed)
node render/render.js --video     # out/video-noaudio.mp4
node render/render.js --cover     # out/cover.png (check the grid crop: crop=1080:1350:0:285)
python3 render/compose.py         # out/cap-theorem-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`. If the
narration changes, run the voice again, edit the captions in `scenes.json` and the cues in `render/scenes/steps.js`.
