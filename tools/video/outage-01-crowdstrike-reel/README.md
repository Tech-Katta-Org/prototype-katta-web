# Reel: "One file crashed 8.5 million Windows computers" (Biggest outages ever, 1/10)

A vertical reel (1080x1920, 30 fps, 35.2 s) for Instagram, YouTube Shorts and LinkedIn about the CrowdStrike channel-file
crash of 19 July 2024. It is part 1 of the 10-part "Biggest outages ever" series. `PREPRODUCTION.md` is the source of truth
for the facts, the words, the scene table and the colours; the attention rules are in `../REEL-BRIEF.md` and the v4 growth
rules in `../REEL-FACTORY.md`. The words are in `scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 34.04 s of voice plus a 1.2 s hold, 35.23 s in all, -14.3 LUFS integrated,
true peak -2.1 dBFS after AAC. Every picture is cued from a spoken word (`S.cue('...')`), so a new take re-times it. `audio/` is
given and must not be regenerated: never run `prep_words.js`, never call ElevenLabs for this reel. Never commit `audio/` or `out/`.

Facts: only the PREPRODUCTION source table (CrowdStrike's root cause analysis and technical details, Microsoft's blog). The
crash screen is generic (no logo, no brand). No mocking.

```
scenes.json              the narration, the caption chunks (29) and the hold after the voice (1.2 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end (76 words)
render/
  scenes/outage.js       the parts every outage reel shares: the series tag, the end card, the date card, the palette, the motion
                         helpers (pop, shake, kinetic words) and the shapes (laptop, person, cloud, shield). Reel 2 copies it unchanged.
  scenes/reel.js         this reel; every time in it is a word cue. Beat by beat, with its first word and time:
                           1 hook     frame 0 (= the cover): series tag, "8.5 MILLION blue screens" (8.5 MILLION coral), a blue-screen laptop (680 px)
                                      that flickers. "file" 0.40 the file chip C-00000291.sys lands; "crashed" 0.72 the number resets and runs up,
                                      the laptop becomes a grid of 20 that flips blue in a wave; the count lands on "million" 1.44; "Windows" 2.72 a
                                      second ripple; "computers" 3.12 the tag "under 1% of all Windows PCs"
                           2 date     "July" 4.32 JULY, "19" 4.64 the day slams in, "2024" 5.56, then the tag "update goes out · 04:09 UTC"
                           3 push     "CrowdStrike" 7.00 the cloud, "pushed" 7.60 packets fan out to four laptops, kinetic TINY 8.08, UPDATE 8.56,
                                      SECURITY 9.44 and SOFTWARE 9.76 with a shield on each laptop
                           4 ask      "The update" 10.72 chip; 21 slots appear and the count runs to 21 and lands on "21" 11.96; "inputs" 12.56
                           5 pass     "The software" 13.44 "needs 21"; the 20 slots fill lilac and the count lands on "20" 15.04; slot 21 turns
                                      coral and dashed, tag "nothing for slot 21"
                           6 crash    "Reading" 16.08 a coral arrow reaches into slot 21; OUT OF BOUNDS 16.56; "twenty-first" 16.96 slot 21 flashes;
                                      "crashed" 17.92 the laptop is blue, black on "Windows" 18.40, spinner, blue again on "boot" 18.96
                           7 pulled   "CrowdStrike" 19.72 a timeline bar 04:09 to 05:27 fills, the counter runs to 78 and lands on "minutes" 21.76;
                                      PULLED 20.32 and the packet returns to the cloud; check on "later" 22.16
                           8 by hand  "But" 23.00 four blue laptops; one person walks along and fixes them one at a time (24.70, 25.20, 25.70, 26.20);
                                      "Safe Mode · delete 1 file"; kinetic EVERY, MACHINE, BY HAND
                           9 lesson   "The lesson" 26.36 three dim rings (1, 100, everyone) light one by one with a check before the next;
                                      kinetic THE LESSON, ROLL OUT, A FEW, STAGED ROLLOUT
                          10 end card "That's" 29.84: wordmark, BIGGEST OUTAGES EVER, PART 1/10, "Next: Facebook vanished for 6 hours",
                                      "Follow for part 2" on "Follow", tech.katta.cc (the pill is hidden)
  engine.js, kit.js      frame engine (tracks, captions with word highlight, audit incl. drawn art, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the
                         words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: outage-01-crowdstrike-reel.mp4, cover.png, contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).

## Colours and rules

Coral is failure (the crash, the empty slot, the bad file, the broken-by-hand machines); lilac `#E8D2FF` and periwinkle are healthy
and the fix; the muted crash blue `#1F5FBF` is used only for crashed screens; the background is the site's dark theme.
No globe in this reel (d3 is not loaded; the engine skips the globe without it).

Checked every 0.1 s by `--audit`: every visible text is inside x 60-1020, y 250-1480 and at least 48 px, and every drawn shape
stays out of the right 150 px (x 930), the top 250 px and at least 24 px above the caption pill (art ends by y 1307). The hero of each
beat is at least 600 px wide (laptop 680 / 640 px, grid 744, timeline 730, slot grid 758, rings 600, cloud and laptops row 780).
Kinetic words leave in 3 frames, counters land on their spoken word, the caption pill is hidden for the hook and the end card.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find
`playwright` or `playwright-core`; `CHROME_PATH` can point at an installed Chrome):

```sh
export NODE_PATH=$(npm root -g)
node render/prep_data.js
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --audit             # text and art inside the safe areas, text >= 48 px
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png (frame 0)
python3 render/compose.py                 # out/outage-01-crowdstrike-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.
