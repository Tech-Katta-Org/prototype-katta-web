# Reel: "Google's login ran out of space" (Biggest outages ever, 8/10)

A vertical reel (1080x1920, 30 fps, 31.9 s) for Instagram, YouTube Shorts and LinkedIn about the Google login (User ID Service) quota outage of 14 December 2020.
It is part 8 of the 10-part "Biggest outages ever" series and is built like reel 7 (`../outage-07-fastly-reel`): the same series tag, end
card, date card, palette and helpers (`render/scenes/outage.js` is a byte-for-byte copy). This reel draws no globe, so the d3 and land-outline
vendor files are not used and `render/index.html` does not load them. `PREPRODUCTION.md` is the source of truth for the facts, the words and
the scene table; the craft rules are in `../REEL-BRIEF.md`. The words are in `scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 30.7 s of voice plus a 1.2 s hold, 31.9 s in all, -14.2 LUFS integrated. Every picture is
cued from a spoken word (`S.cue('...')`). `audio/` is given and must not be regenerated: never run `prep_words.js`, never call ElevenLabs for
this reel. Never commit `audio/` or `out/`.

Facts: only Google's own incident report of 14 Dec 2020 (see the PREPRODUCTION table). The art is generic: three app cards with the names as plain text, a LOGIN node and
service box, a database cylinder, quota gauges with white limit lines, an old-tool and a new-quota-system box, a timer ring, a dot world map, a usage chart. No logo,
no engineer named, no mocking.

```
scenes.json              the narration, the caption chunks (26) and the hold after the voice (1.2 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end
render/
  scenes/outage.js       shared with reels 1 to 7 (unchanged): series tag (8/10), end card, date card, palette, motion helpers
  scenes/reel.js         this reel; every time in it is a word cue. Beat by beat, with its first word and time:
                           1 hook     frame 0 (= the cover): series tag, "Google's login ran out of space" ("Google's login" coral, 110 px) and the hero: three app
                                      cards (Gmail, YouTube, Docs) at "Couldn't sign in", coral wires to one LOGIN node and a storage gauge pinned at FULL; a hit on each
                                      name ("Gmail" 0.00, "YouTube" 0.72, "Docs" 2.12), "failed" 2.48 kinetic FAILED, "together" 2.88 all three hit, kinetic TOGETHER
                           2 date     "December" 3.92 the month, the day 14 slams in, "2020" 4.48 the year, tag 03:46 PT
                           3 cause    "The cause" 5.68 the three cards wire to LOGIN SERVICE over a DATABASE and a quota gauge (half full), "login" 7.20 a ring on the box,
                                      "ran" 8.00 the gauge climbs, "quota" 9.04 it touches the white LIMIT line, turns coral, chip QUOTA FULL
                           4 old tool "A migration" 9.84 OLD TOOL (left behind) and NEW QUOTA SYSTEM, a USAGE card (grey ?) and the REAL USAGE bar (high, under its limit
                                      line), "left" 10.68 the old tool's edge turns coral, "reporting" 11.68 the arrow old to new and a dot, "zero" 13.04 a huge coral 0
                           5 shrank   "So" 13.96 write arrows flow into the database, "shrank" 14.72 the LIMIT line slides below the real usage (the excess turns
                                      coral), "stopped" 16.56 the write dots bounce off the lid (white cross), "writes" 17.68 the stamp WRITES + cross
                           6 45 min   "About" 18.44 a ring and counter run 0 to 45 min (landing on "minutes" 19.36) over a dot world map, "failed" 20.08 the map turns
                                      coral in a ripple from the US west coast, chip FAILED SIGN-INS, "worldwide" 20.96 kinetic WORLDWIDE
                           7 lesson   "The lesson" 22.12 a usage chart with a steady line and two grey dashed guard chips, "drops" 25.04 the line falls to 0, "zero" 25.60 an
                                      alarm marker and the chips light up lilac (ALERT ON SUDDEN ZERO, then FAIL SAFE: KEEP OLD QUOTA)
                           8 end card "That's part" 26.56: PART 8/10, "Next: 15 hours of AWS chaos (Oct 2025)", a small copy of the frame-0 hero (three cards over one
                                      node), "Follow for part 9", tech.katta.cc
  engine.js, kit.js      frame engine (captions with word highlight, audit incl. drawn art, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the
                         words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet (every 2 s) and the review sheet (every 1 s)
out/                     generated, not committed: outage-08-google-quota-reel.mp4, cover.png, contact-sheet.png, review/sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).

## Colours and rules

Coral is failure (the failed cards, the wires to the node, the full gauge, the shrunk quota's excess, the 0, the blocked writes, the failed sign-in map); lilac `#E8D2FF`
and periwinkle are healthy and the fix; white is the limit line, the cross and the neutral. No green. Checked every 0.1 s by
`--audit`: every visible text is inside x 60-1020, y 250-1480 and at least 48 px, and every drawn shape stays out of the right 150 px, the top
250 px and at least 24 px above the caption pill. Layout (as reel 7): the kinetic word is one line with its baseline at y 475 (no bigger than 170 px, so its slam never
touches the series tag); the art fills y 520-1357; the caption pill sits just under it (top y 1380 in `render/common.css`, text bottom about y 1465). The hero (frame 0) is
700 px tall: two hook lines (110 px, weight 600 so they fit 822 px), three 244 x 300 px cards, a 440 x 120 px LOGIN node and a 440 x 50 px gauge.

Known simplifications (flagged for review):
- Frame 0 is the cover, so the three cards are already failed; the "flip to the error state together" of the scene table is shown as a hit on each name and a joint hit on "failed together".
- The gauges, the usage bar and the chart carry no numbers (the report gives none). In beat 3 the gauge is full when usage touches the limit; in beat 5 the same quota is drawn on an absolute scale (usage 78 %, limit sliding from 100 % to 45 %), which is the mechanism, not a measurement.
- The report says about 47 minutes; the voice says "about 45", so the timer ring and counter run to 45.
- The dot world map is hand-drawn from rough continent outlines (no map data file); the coral ripple from the US west coast is illustrative.
- The grey dashed chips in beat 7 (ALERT ON SUDDEN ZERO, FAIL SAFE: KEEP OLD QUOTA) are the lesson drawn as two guards; the report's fix is "review the quota system to fail safe when usage reports drop suddenly".
- The third app card says "Docs" (the voice says "Google Docs"): "Google Docs" does not fit a 244 px card at 48 px.
- At t 4.0 the date card's day lands 0.06 s after the month (shared component), so one frame shows the header before the 14.
- The end card's lower half is empty for its first second (the staged landing of its elements, as in reel 7).

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find `playwright`;
`CHROME_PATH` can point at an installed Chrome):

```sh
export NODE_PATH=$(npm root -g)
node render/prep_data.js
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --audit             # text and art inside the safe areas, text >= 48 px
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png (frame 0)
python3 render/compose.py                 # out/outage-08-google-quota-reel.mp4, out/contact-sheet.png, out/review/sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.
