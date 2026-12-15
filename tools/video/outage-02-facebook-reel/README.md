# Reel: "Facebook vanished for 6 hours" (Biggest outages ever, 2/10)

A vertical reel (1080x1920, 30 fps, 43.6 s) for Instagram, YouTube Shorts and LinkedIn about the Facebook, Instagram and WhatsApp
outage of 4 October 2021. It is part 2 of the 10-part "Biggest outages ever" series and is built exactly like reel 1
(`../outage-01-crowdstrike-reel`): the same series tag, end card, date card, palette and helpers (`render/scenes/outage.js` is a
byte-for-byte copy). `PREPRODUCTION.md` is the source of truth for the facts, the words, the scene table and the colours; the
attention rules are in `../REEL-BRIEF.md` and the v4 growth rules in `../REEL-FACTORY.md`. The words are in `scenes.json`
(`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 42.45 s of voice plus a 1.2 s hold, 43.63 s in all, -14.2 LUFS integrated,
true peak -2.3 dBFS after AAC. The voice runs long for the 20-25 s growth rule, so the picture changes every 1-2 s (kinetic words,
counters, new shapes on almost every word). Every picture is cued from a spoken word (`S.cue('...')`). `audio/` is given and must not
be regenerated: never run `prep_words.js`, never call ElevenLabs for this reel. Never commit `audio/` or `out/`.

Facts: only the Meta Engineering post of 5 Oct 2021 as listed in the PREPRODUCTION table (a routine command to assess backbone
capacity took down all backbone connections; the audit tool's bug let it through; the DNS servers withdrew when they could not reach the
data centers; internal tools failed too; engineers went on-site, with extra time for secure access; about six hours). Nothing about badges
or doors that did not work (press reports, not Meta). The three app rows are generic rounded rows with a plain glyph and text (no logos). The globe
dots are illustrative data-center places, not named sites. No mocking.

```
scenes.json              the narration, the caption chunks (39) and the hold after the voice (1.2 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end (110 words)
render/
  scenes/outage.js       shared with reel 1: series tag (2/10), end card, date card, palette, motion helpers, laptop, person, shield
  scenes/reel.js         this reel; every time in it is a word cue. Beat by beat, with its first word and time:
                           1 hook     frame 0 (= the cover): series tag, "Facebook vanished for 6 hours" (vanished coral), three flickering generic
                                      rows. The hour counter runs 0 to 6 and lands on "hours" 0.64; the rows grey out on "Facebook" 1.52,
                                      "Instagram" 2.24, "WhatsApp" 3.04 and dissolve on "vanished" 3.84; tag "gone from the internet" on "internet" 4.80
                           2 date     "October" 5.60, "4" 6.16, "2021" 6.76, tag "about 6 hours offline"
                           3 command  "A routine" 8.04 a terminal; ROUTINE 8.16; the command `check backbone capacity` types from "went" 9.04;
                                      CHECK 9.56, CAPACITY 10.08, "checking..." when it is typed
                           4 backbone "Instead" 11.44 a globe with six illustrative data centers joined by lilac links (packets run on them);
                                      "cut" 12.24 the links go coral one by one (a cross each), all cut before "network" 14.24; the tag
                                      "Facebook's global network" on 13.36, ALL DOWN on "network"
                           5 safety   "A safety" 15.12 a lane command -> audit shield -> network; the command stops at the shield on "blocked" 16.40;
                                      the shield flickers on "but" 17.28 and cracks on "bug" 18.04, the command passes and the network turns coral
                           6 DNS      "Cut" 18.72 the lines from the data centers to three DNS servers are cut one by one (Cut / off / from);
                                      the data centers pulse on "centers" 19.84; the DNS servers appear on "Facebook's" 20.52 and switch off one by
                                      one on "offline" 22.80; the label becomes "switching themselves off" on "themselves"
                           7 find     "So" 23.84 a phone-book card; "find" 24.92 facebook.com -> ??? (blank, coral); "not" 25.92 the engineers' laptop,
                                      three "can't connect" rows on "own", "engineers'", "tools"
                           8 on-site  "People" 28.32 a person walks to a data center; "extra" 31.52 SECURE ACCESS and a lock that opens slowly through
                                      "security"; "bring it back" 32.80 the door opens and the four links relight one by one
                           9 lesson   "The lesson" 33.92 a person and the network; "way" 35.20 the lilac OUT-OF-BAND ACCESS path stays lit; "that" 35.76
                                      the network gets a check; "through" 36.64 the main path (coral) is drawn and breaks on "broken" 37.52
                          10 end card "That's part" 38.40: the end card of reel 1 with PART 2/10, "Next: a typo that broke half the internet
                                      (AWS S3, 2017)", "Follow for part 3" on "Follow", tech.katta.cc (the pill is hidden)
  engine.js, kit.js      frame engine (globe, tracks, captions with word highlight, audit incl. drawn art, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
  vendor/                d3-geo, topojson and the world land outline (for the globe in beat 4)
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the
                         words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: outage-02-facebook-reel.mp4, cover.png, contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).

## Colours and rules

Coral is failure (the cut links, the cracked shield, the blank address, the OFF servers, the broken main path); lilac `#E8D2FF` and
periwinkle are healthy and the fix (the lit links, the out-of-band path); the background is the site's dark theme. The globe is used
only in beat 4 and stays at least 600 px wide with every arc inside y 1307.

Checked every 0.1 s by `--audit`: every visible text is inside x 60-1020, y 250-1480 and at least 48 px, and every drawn shape stays
out of the right 150 px (x 930), the top 250 px and at least 24 px above the caption pill. The hero of each beat is at least 600 px wide
(app rows 600, terminal 780, globe 604, lane 780, server rows 700+, phone book 780, laptop 670, scene 780, rings of beat 9 780).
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
python3 render/compose.py                 # out/outage-02-facebook-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.
