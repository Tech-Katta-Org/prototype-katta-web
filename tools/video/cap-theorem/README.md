# Video: CAP theorem

The narrated video for `concepts/cap-theorem` (CONCEPT // 07, a paid article). 1920×1080 at 30 fps, 11 chapters:
an opening, the article's nine sections, and a recap. It was made the way tech-katta-context
`08-VIDEOS-AND-REELS.md` describes, from the `data-modelling` folder. The short reel for this article is in
`../cap-theorem-reel/`.

The story is the article's: Priya (New York, in London for work) orders the last mushroom risotto at Olive & Thyme
(restaurant 58, Nadia's), order 9214, $18.40, at 19:30, as the link between Virginia and Frankfurt drops and the
till sells the same portion. The chapters use the article's own 14 figures (`cap-…`), driven from the voice, plus
panels drawn for this video (the rule, the vote, the merge, five writes in a row, the settings, the recipe).

```
scenes.json            the chapters: id, heading, narration (what the voice says), visuals (what the screen shows)
audio/<id>.mp3         the voice-over, one clip per chapter
audio/<id>.words.json  each word's start and end, in seconds (every caption and visual cue is timed from these)
audio/STANDIN.txt      present while the clips are the local stand-in voice (tools/video/standin_voice.py), not the
                       real one; delete it when the ElevenLabs clips (same narration) replace them
render/                the code that draws and renders the video
  scenes/<id>.js       one chapter: its panels and when each appears (cued from words), ending in the tip card
  engine.js, kit.js    the timeline engine (seek(t) draws the frame at time t) and the shared panels and tweens
                       (kit.js has K.tipList, the "In the interview" card as three lines that light up as spoken)
  common.css, fonts/   the look: tech.katta.cc's dark pastel theme, the Concepts lilac, the site's fonts
  index.html           the page Playwright opens, one chapter at a time (?scene=<id>)
  build_figs.mjs       draws the article's figures into render/src/figs.json, for this video only (the article is
                       paid, so its figures are not on the public 3D site and site3d-figs/ has no file for them)
  prep_data.js         builds render/data.js: scenes, words, caption cues and the figures
  render.js            renders a chapter to out/scenes/<id>.mp4, or sample frames (--png t1,t2…)
  compose.py           joins the chapters (0.4 s cross-fades), mixes and normalises the audio (−16 LUFS),
                       writes out/cap-theorem.mp4, the .srt, frames every 20 s and the contact sheet
  lint.js              lists which panels are on screen over time, to catch overlaps and empty frames
```

## Rebuild

From this folder, with Node, Python 3, ffmpeg and Playwright's Chromium (`export NODE_PATH=$(npm root -g)`):

```sh
node render/build_figs.mjs       # render/src/figs.json (needs frontend/node_modules)
node render/prep_data.js
node render/render.js --all --jobs 2   # each chapter to out/scenes/
python3 render/compose.py        # (only if render.js finished without "failed chapters") out/cap-theorem.mp4, .srt,
                                 # out/check/, out/contact-sheet.png
```

`out/`, `audio/` (while it is the stand-in), `render/data.js`, `render/timeline.json` and `render/src/` are generated
and not committed.

## Voice

The clips are the local stand-in voice for now (`audio/STANDIN.txt` lists them): make them with
`tools/video/.venv/bin/python tools/video/standin_voice.py tools/video/cap-theorem`. Times are spoken in the
24-hour style the article uses ("nineteen thirty", "nineteen thirty-three", "eighteen hundred"), as are the ids
("order ninety-two fourteen"); the URL is written "tech dot katta dot cc" and the captions turn it back into
`tech.katta.cc`.

## When the real voice arrives

Copy the ElevenLabs clips over `audio/<id>.mp3` and `audio/<id>.words.json` (same narration, word for word), delete
`audio/STANDIN.txt`, and run the rebuild steps again. Every visual is cued from a phrase (`S.cue('…')`), so the
picture re-times itself; `S.cue` throws if a phrase is missing, so a changed word breaks loudly.

To check a chapter while changing it: `node render/render.js <id> --png 3,10,20` writes those moments to
`out/samples/`, and `node render/lint.js <id>` lists the panels on screen over time.
