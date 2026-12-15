# Reel: "One setting broke Reddit, Amazon and gov.uk" (Biggest outages ever, 7/10)

A vertical reel (1080x1920, 30 fps, 35.4 s) for Instagram, YouTube Shorts and LinkedIn about the Fastly outage of 8 June 2021.
It is part 7 of the 10-part "Biggest outages ever" series and is built like reel 6 (`../outage-06-cloudflare-regex-reel`): the same series tag, end
card, date card, palette and helpers (`render/scenes/outage.js` is a byte-for-byte copy). This reel draws no globe, so the d3 and land-outline
vendor files of reel 6 are not copied and `render/index.html` does not load them. `PREPRODUCTION.md` is the source of truth for the facts, the words and
the scene table; the craft rules are in `../REEL-BRIEF.md`. The words are in `scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 34.2 s of voice plus a 1.2 s hold, 35.4 s in all, -14.4 LUFS integrated. Every picture is
cued from a spoken word (`S.cue('...')`). `audio/` is given and must not be regenerated: never run `prep_words.js`, never call ElevenLabs for
this reel. Never commit `audio/` or `out/`.

Facts: only Fastly's own summary of the 8 June 2021 outage (see the PREPRODUCTION table). The art is generic: three browser cards with the site names as
plain text (the sites are reported, not named in Fastly's post), a FASTLY node, a CDN band, a code box with a bug, a customer card with one toggle, a grid
of 20 edge nodes, two timers. No logo, no engineer named, no mocking.

```
scenes.json              the narration, the caption chunks (29) and the hold after the voice (1.2 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end
render/
  scenes/outage.js       shared with reels 1 to 6 (unchanged): series tag (7/10), end card, date card, palette, motion helpers
  scenes/reel.js         this reel; every time in it is a word cue. Beat by beat, with its first word and time:
                           1 hook     frame 0 (= the cover): series tag, "1 setting broke the web" ("1 setting" coral) and the hero: three browser cards
                                      (Reddit, Amazon, GOV.UK) at 503, coral wires down to one glowing FASTLY node; a hit on each name ("Reddit" 0.00,
                                      "Amazon" 0.72, "UK" 1.76), "went" 3.12 the kinetic DOWN, "same" 4.16 the kinetic SAME MOMENT and all three cards hit together
                           2 date     "June" 5.52 the month, the day 8 slams in 0.2 s later, "2021" 5.92 the year, tag 09:47 UTC
                           3 CDN      "They" 7.36 the three sites (healthy), the CDN band with its full label "CDN · FASTLY" and its sublabel, "all" 7.60 the big users and
                                      the lines user to band to site, "Fastly" 10.20 a ring pulses on the band and the kinetic FASTLY
                           4 bug      "A month" 11.20 the calendar strip 12 MAY to 8 JUN and the CDN CODE box, "hidden" 12.40 the bug on the 12 MAY dot,
                                      "bug" 12.80 the bug slides into the code line, "shipped" 13.32 it lands, turns grey, chip HIDDEN BUG · DORMANT
                           5 setting  "Then" 14.24 the customer card and its SETTING row, "changed" 15.44 a cursor clicks the toggle and it flips,
                                      "valid" 17.12 the VALID stamp (white check) and a pulse runs down into the box, 17.90 the bug wakes coral, chip BUG TRIGGERED
                           6 errors   "85%" 18.16 the counter climbs to 85% (lands inside the word) while 17 of 20 edge-node tiles turn coral on the same
                                      easing, "returning" 20.80 error rings, "errors" 21.56 the kinetic ERRORS
                           7 timers   "spotted" 22.68 the DETECTED card, "one" 23.44 its 1, "minute" 23.68 the white check, "fixed" 24.44 the FIXED MOST counter
                                      0 to 49 min while 16 of the 17 coral tiles recover, "49" 25.40 it lands and the 95% HEALTHY chip appears (19 of 20 tiles)
                           8 lesson   "The lesson" 26.40 the sites hang from one FASTLY node, "One provider" 27.36 the kinetic ONE PROVIDER, "point" 28.80 the node
                                      glows coral and the chip SINGLE POINT OF FAILURE, "of" 29.12 a dashed second node (OTHER CDN) appears and the node
                                      slides left, "failure" 29.64 the first node's lines snap (white cross), the second takes the traffic, chip MULTI-CDN / FAILOVER
                           9 end card "That's part" 30.19: PART 7/10, "Next: Google's login ran out of quota (Gmail, YouTube down)", a small copy of the
                                      frame-0 hero (three cards over one node), "Follow for part 8", tech.katta.cc
  engine.js, kit.js      frame engine (captions with word highlight, audit incl. drawn art, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the
                         words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: outage-07-fastly-reel.mp4, cover.png, contact-sheet.png, review/sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).

## Colours and rules

Coral is failure (the 503 cards, the wires to the node, the triggered bug, the failed edge nodes, the 85%); lilac `#E8D2FF` and periwinkle are healthy
and the fix; white is the good state (the VALID check, recovered nodes, the failover chip). No green: VALID is a white check. Checked every 0.1 s by
`--audit`: every visible text is inside x 60-1020, y 250-1480 and at least 48 px, and every drawn shape stays out of the right 150 px, the top
250 px and at least 24 px above the caption pill. Layout of this reel: the kinetic word is one line with its baseline at y 475; the art fills y 520-1357; the caption pill
sits just under it (top y 1380 in `render/common.css`, text bottom about y 1465), so `render/engine.js` lets art end at y 1357 instead of 1307 (a deliberate change to this reel's copies of those two files).
The hero (frame 0) is 700 px tall: two hook lines, three 244 x 300 px cards at 503, a 440 x 200 px FASTLY node. The grid tiles are 132 x 104 px.

Known simplifications (flagged for review):
- The 20 edge-node tiles stand in for Fastly's network: 17 coral of 20 is 85%, 19 healthy of 20 is 95% (illustrative, the post gives only the percentages).
- "503 error" on the site cards is the generic error code of an outage page; Fastly's post does not print it (the PREPRODUCTION scene table asks for it).
- Frame 0 is the cover, so the three cards are already at 503; the "flip to error at the same instant" of the scene table is shown as a hit on each name and a
  joint hit on "same moment" rather than a flip from healthy.
- The bug icon, the CDN code box and the setting toggle are generic: Fastly's post names neither the bug nor the customer setting.
- The second CDN ("OTHER CDN", failover) is the lesson drawn as a picture; it is not in Fastly's post.
- Beat 8 is short: the failover chip shows for about 0.45 s before the end card (the lesson sentence ends 0.05 s before "That's part"), so it is the biggest chip (64 px, lilac with a coral ring that grows once).
- Kinetic words are one line (a two-line word would sit on the 520-1357 art band): DOWN, SAME MOMENT, ONE CDN, FASTLY, EARLIER, HIDDEN BUG, CUSTOMER, SETTING, VALID, ERRORS, ONE MINUTE, FIXED, THE LESSON, PROVIDER, FAILURE.
- The three hero cards are 244 px wide, not 280: with a 150 px right safe zone, three cards, two gaps and the hit shake fit x 138-922 at most.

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
python3 render/compose.py                 # out/outage-07-fastly-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.
