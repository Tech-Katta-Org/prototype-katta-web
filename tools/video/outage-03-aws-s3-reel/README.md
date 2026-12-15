# Reel: "One typo broke thousands of websites" (Biggest outages ever, 3/10)

A vertical reel (1080x1920, 30 fps, 33.1 s) for Instagram, YouTube Shorts and LinkedIn about the AWS S3 outage in US-EAST-1 of
28 February 2017. It is part 3 of the 10-part "Biggest outages ever" series and is built like reel 2
(`../outage-02-facebook-reel`): the same series tag, end card, date card, palette and helpers (`render/scenes/outage.js` is a
byte-for-byte copy). `PREPRODUCTION.md` is the source of truth for the facts, the words and the scene table; the craft rules are in
`../REEL-BRIEF.md`. The words are in `scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 31.95 s of voice plus a 1.2 s hold, 33.13 s in all, -14.2 LUFS integrated.
Every picture is cued from a spoken word (`S.cue('...')`). `audio/` is given and must not be regenerated: never run
`prep_words.js`, never call ElevenLabs for this reel. Never commit `audio/` or `out/`.

Facts: only AWS's "Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region" (March 2017), as listed in
the PREPRODUCTION table. "Thousands of websites" is widely reported, not in AWS's summary; the voice says it, so the art shows generic
site tiles (mini browser windows, no text, no logos). The command is generic (`remove-capacity --servers <n>`), not real AWS syntax;
the bucket is a generic icon labelled "S3". The status page uses white checkmarks (no green). No mocking of AWS or the engineer.

```
scenes.json              the narration, the caption chunks (26) and the hold after the voice (1.2 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end (73 words)
render/
  scenes/outage.js       shared with reels 1 and 2 (unchanged): series tag (3/10), end card, date card, palette, motion helpers
  scenes/reel.js         this reel; every time in it is a word cue. Beat by beat, with its first word and time:
                           1 hook     frame 0 (= the cover): series tag, "One typo. Thousands of sites down." (typo coral), 12 generic site tiles
                                      (3 already down, the rest flicker) behind a terminal with `<n>` in coral. On "thousands" 1.44 the
                                      terminal card becomes a counter that lands "1,000s" on "websites" 2.16; the tiles grey out in a wave
                           2 date     "February" 3.28, "2017" 3.92, the day 28 slams in 4.22, tag "9:37 AM PST"
                           3 command  "An" 5.52 a terminal and a rack of 12 S3 server blocks; "ran" 7.04 the command types; "few" 8.48 two
                                      blocks light up; "S3" 8.80 the label "S3 servers"
                           4 wrong    "input" 10.56 the `<n>` argument is boxed, "wrong" 11.12 it turns coral and the terminal shakes,
                                      "removed" 12.20 nine of the twelve blocks drop out one by one (coral crosses), FAR MORE on "far" 12.56
                           5 outage   "S3" 13.76 a map pin, label "US-EAST-1 · N. Virginia"; the clock appears at 14.47, the hand sweeps from
                                      "went" 14.88 and the number lands on "four" 16.04; the pin goes coral on "down" 15.12; "hours" 16.24
                           6 status   "Even" 17.20 a status-page card with white checks and a grey S3 bucket; the spinner stops with a cross on
                                      "couldn't" 19.44; "depended" 20.64 the line to the bucket lights; "S3" 21.40 the bucket turns coral
                           7 fix      "The" 22.36 the rack again (two rows of six); "remove" 24.00 the top row leaves one block at a time;
                                      "never" 25.76 the SAFE MINIMUM line draws in from both edges; "below" 26.08 a bottom block lifts and
                                      bounces back; "safe" 26.60 the label
                           8 end card "That's part" 27.76: the end card with PART 3/10, "Next: $460 million lost in 45 minutes (Knight Capital)",
                                      a small copy of the frame-0 terminal over greyed tiles, "Follow for part 4", tech.katta.cc
  engine.js, kit.js      frame engine (captions with word highlight, audit incl. drawn art, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the
                         words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: outage-03-aws-s3-reel.mp4, cover.png, contact-sheet.png, review/sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).
This reel draws no globe, so `index.html` does not load d3 or the land outline (`vendor/` is not copied).

## Colours and rules

Coral is failure (the wrong argument, the dropped blocks, the dead tiles, the frozen status page, the down bucket); lilac `#E8D2FF` and
periwinkle are healthy and the fix (the safe-minimum line, the blocks that stay); white is the good state (checks). Checked every 0.1 s
by `--audit`: every visible text is inside x 60-1020, y 250-1480 and at least 48 px, and every drawn shape stays out of the right 150 px,
the top 250 px and at least 24 px above the caption pill. Heroes are 750 px wide (x 165-915). Labels sit inside their tiles with 22 px
padding; the two segments of the SAFE MINIMUM line stop 16 px short of its label so no line crosses a label.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find
`playwright`; `CHROME_PATH` can point at an installed Chrome):

```sh
export NODE_PATH=$(npm root -g)
node render/prep_data.js
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --audit             # text and art inside the safe areas, text >= 48 px
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png (frame 0)
python3 render/compose.py                 # out/outage-03-aws-s3-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.
