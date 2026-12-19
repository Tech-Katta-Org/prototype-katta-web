# Reel: "One permission change took down a big part of the web" (Biggest outages ever, 10/10, the finale)

A vertical reel (1080x1920, 30 fps, 32.3 s) for Instagram, YouTube Shorts and LinkedIn about the Cloudflare outage of 18 November 2025.
It is part 10 of the 10-part "Biggest outages ever" series and is built like reel 9 (`../outage-09-aws-dynamodb-dns-reel`): the same palette,
date card, helpers and render pipeline (`render/scenes/outage.js` is a byte-for-byte copy). It draws no globe, so `render/index.html` does not load d3.
`PREPRODUCTION.md` is the source of truth for the facts, the words and the scene table; the craft rules are in `../REEL-BRIEF.md`.
The words are in `scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 31.1 s of voice plus a 1.2 s hold, 32.3 s in all, -14.2 LUFS integrated. Every picture is cued from a spoken word
(`S.cue('...')`). `audio/` is given and must not be regenerated: never run `prep_words.js`, never call ElevenLabs for this reel. Never commit `audio/` or `out/`.

Facts: only Cloudflare's own postmortem (see the PREPRODUCTION table). The art is generic: "Cloudflare", "ClickHouse" and "Proxy" are plain text, no logo; browser cards,
a database cylinder, a padlock, a results panel, a document, a gear, a gate. The finale end card has ten generic icon tiles (no logos).

```
scenes.json              the narration, the caption chunks (28) and the hold after the voice (1.2 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end
render/
  scenes/outage.js       shared with reels 1 to 9 (unchanged): palette, motion helpers, date card, kinetic words
  scenes/reel.js         this reel; every time in it is a word cue. Beat by beat:
                           1 hook     frame 0 (= the cover): the two-line series tag, "1 permission change broke the web" ("1 permission change" coral), a flat cloud CLOUDFLARE wired to
                                      six browser cards that all show "5xx error" (coral packets run down the wires); "Cloudflare" CLOUDFLARE, "errors" a shock wave and ERRORS, "for hours" FOR HOURS
                           2 date     "November" 4.08 the card: NOVEMBER, 18, "2025" the year, tag STARTED 11:20 UTC
                           3 permission  "It" the CLICKHOUSE cylinder, "started" the card with a shut lock, "permission" 7.92 the lock opens, "change" SEES: TABLES becomes + UNDERLYING TABLES
                           4 query    "A query" the QUERY chip and the result panel (dashed slots wait on the right), "returned" five rows, "twice" 11.16 a ghost copy of every row, 5 ROWS becomes 10 ROWS
                           5 file     "A config" the FEATURE FILE panel with its size bar and the LIMIT 200 line, and the proxy (RUNNING) joined by an arrow; "doubled" the bar grows, x2;
                                      "limit" 14.96 the bar is coral beyond the line; "crashed" 17.08 the proxy shakes, turns coral, a white cross, CRASHED
                           6 flicker  "Worse" a 5 MIN clock, the new file and the NETWORK bar; the file and the network flip together on "rebuilt", "minutes", "network", "flickered", "up", "down";
                                      a stripe strip under the status records every flip
                           7 lesson   "The lesson" the VALIDATE gate (SIZE, DUPLICATES, LIMITS): "Validate" a good file passes and lights the checks, "like" a bad file arrives, "code" a coral cross stops
                                      it and CONFIG = CODE lights up
                           8 end card "That was" 27.12: BIGGEST OUTAGES EVER, 10/10 COMPLETE, ten icon tiles (one per part, the tenth on "ever"), a small copy of the frame-0 hero,
                                      "Which one next?", "Comment 👇", tech.katta.cc
  engine.js, kit.js      frame engine (captions with word highlight, audit incl. drawn art, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet (every 2 s) and the review sheet (every 1 s)
out/                     generated, not committed: outage-10-cloudflare-config-reel.mp4, cover.png, contact-sheet.png, review/sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).

## Colours and rules

Coral is failure (the error cards, the 5xx, the open lock, the doubled rows, the part of the bar over the limit, the crashed proxy, DOWN, the bad file and its cross); lilac `#E8D2FF` and
periwinkle are healthy and the fix (UP, GOOD, the gate); white is neutral. No green: "up" is lilac, "down" is coral. Checked every 0.1 s by `--audit`: every visible text is inside
x 60-1020, y 250-1480 and at least 48 px, and every drawn shape stays out of the right 150 px, the top 250 px and at least 24 px above the caption pill. Layout (as reels 7 to 9): the kinetic
word is one line with its baseline at y 475 (at most 140 px here); the art fills y 520-1357; the caption pill sits just under it (top y 1380). The frame-0 hero is about 620 px tall (cloud
and six cards, y 730-1350) under a three-line hook.

Known simplifications (flagged for review):
- The series tag is two lines ("BIGGEST OUTAGES EVER" / "10/10 · FINALE"): on one line it is 920 px wide at 48 px. Because it ends at y 374, kinetic words are capped at 140 px (cap top y 377).
- The hook is three lines ("1 permission" / "change" / "broke the web") at 118 px so that it is 110 px or more; the hero starts below it at y 730, about 620 px tall.
- The result rows (`feature_1` to `feature_5`, 5 ROWS then 10 ROWS) are illustrative names and counts, not Cloudflare's. The size bar has no counts: the limit line (LIMIT 200 is from the postmortem) is at 65 % of
  the track, the normal file at 40 % and the doubled one at 85 %, so "doubled" really crosses the line.
- The flicker is a picture of the postmortem's "good or bad depending on which node ran the query": the flips are spaced to land on spoken words, and the 5 MIN ring fills between one flip and the next (it is not a real-time clock).
- The date card says 18 NOVEMBER 2025, STARTED 11:20 UTC (the day and time are from the postmortem; the voice says only "November 2025").
- The end card tiles (CrowdStrike, Facebook, S3, Knight, GitLab, Cloudflare regex, Fastly, Google, AWS, Cloudflare) are generic icons: crashed laptop, broken network, bucket, falling chart, database with a cross,
  asterisk, bolt, gauge, empty slot, file. The 10th (this part) is lilac. The yellow 👇 is the emoji font's own glyph, asked for by the end-card text.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find `playwright`; `CHROME_PATH` can point at an installed Chrome):

```sh
export NODE_PATH=$(npm root -g)
node render/prep_data.js
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --audit             # text and art inside the safe areas, text >= 48 px
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png (frame 0)
python3 render/compose.py                 # out/outage-10-cloudflare-config-reel.mp4, out/contact-sheet.png, out/review/sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.
