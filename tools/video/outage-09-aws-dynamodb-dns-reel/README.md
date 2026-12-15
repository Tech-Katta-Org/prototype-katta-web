# Reel: "One empty DNS record broke AWS for 15 hours" (Biggest outages ever, 9/10)

A vertical reel (1080x1920, 30 fps, 35.5 s) for Instagram, YouTube Shorts and LinkedIn about the AWS us-east-1 DynamoDB DNS outage of 19-20 October 2025.
It is part 9 of the 10-part "Biggest outages ever" series and is built like reel 8 (`../outage-08-google-quota-reel`): the same series tag, end
card, date card, palette and helpers (`render/scenes/outage.js` is a byte-for-byte copy). This reel draws no globe, so the d3 and land-outline
vendor files are not used and `render/index.html` does not load them. `PREPRODUCTION.md` is the source of truth for the facts, the words and
the scene table; the craft rules are in `../REEL-BRIEF.md`. The words are in `scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 34.3 s of voice plus a 1.2 s hold, 35.5 s in all, -14.3 LUFS integrated. Every picture is
cued from a spoken word (`S.cue('...')`). `audio/` is given and must not be regenerated: never run `prep_words.js`, never call ElevenLabs for
this reel. Never commit `audio/` or `out/`.

Facts: only AWS's own post-event summary (see the PREPRODUCTION table). The art is generic: AWS, DynamoDB and EC2 are plain text, no logo; six generic app cards, a DNS directory,
two "enactor" boxes with gears, a plan slip, a database cylinder and a dependency stack. The addresses on screen are from the documentation range 203.0.113.x. No engineer named, no mocking.

```
scenes.json              the narration, the caption chunks (28) and the hold after the voice (1.2 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end
render/
  scenes/outage.js       shared with reels 1 to 8 (unchanged): series tag (9/10), end card, date card, palette, motion helpers
  scenes/reel.js         this reel; every time in it is a word cue. Beat by beat:
                           1 hook     frame 0 (= the cover): series tag, "1 empty record broke AWS" ("1 empty record" coral), the hero: a DNS card (dynamodb.us-east-1 -> an empty
                                      coral slot, blinking cursor) over six app cards at error (they flash healthy now and then and break again); "hours" 1.20 the DNS card becomes a
                                      15 HOURS counter, kinetic 15 HOURS, then APPS, INTERNET, BREAKING (cards hit, rings)
                           2 date     "October" 5.04 the month, the day 20, "2025" the year, tag US-EAST-1
                           3 root     "The root" 7.12 a DNS directory (grey bars + one focus row), "DynamoDB" the hostname, "AWS's" the tag US-EAST-1 BIGGEST REGION, "turned" the two
                                      addresses flicker, "empty" 13.36 they vanish and the cell reads EMPTY
                           4 race     "Two" 14.08 two lanes and ENACTOR A over the LIVE PLAN, "copies" ENACTOR B splits off, "raced" both run down their lane, B lands NEW PLAN, A lands
                                      OLD PLAN over it, "cleanup" B becomes CLEANUP, "deleted" 17.52 the broom sweeps and the plan shatters, "live plan" a dashed LIVE PLAN slot + cross
                           5 effect   "No address" 19.28 YOUR APP, an arrow that hits a ? and bounces, the DynamoDB cylinder; "no database" it turns coral
                           6 stack    "Then EC2" 21.60 DYNAMODB (coral) and EC2, ghosts for the rest, "services/built/on it" fill the stack, "stumbled" 24.32 the blocks wobble and turn coral bottom-up
                           7 lesson   "The lesson" 26.16 the two enactors over the plan, "Guard" a lock snaps in (ONE WRITER AT A TIME), "against" a shield lands (NEVER DELETE THE LIVE PLAN)
                           8 end card "That's part" 29.92: PART 9/10, "Finale: Cloudflare, Nov 2025 / the config file that doubled", a small copy of the frame-0 hero, "Follow for the finale", tech.katta.cc
  engine.js, kit.js      frame engine (captions with word highlight, audit incl. drawn art, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet (every 2 s) and the review sheet (every 1 s)
out/                     generated, not committed: outage-09-aws-dynamodb-dns-reel.mp4, cover.png, contact-sheet.png, review/sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).

## Colours and rules

Coral is failure (the error cards, the empty slot and EMPTY, the old plan's edge, the shards, the ?, DynamoDB when down, the failed stack); lilac `#E8D2FF` and periwinkle are healthy and
the fix (the guards); white is the new plan, the cross and the neutral. No green. Checked every 0.1 s by `--audit`: every visible text is inside x 60-1020, y 250-1480 and at least 48 px,
and every drawn shape stays out of the right 150 px, the top 250 px and at least 24 px above the caption pill. Layout (as reels 7 and 8): the kinetic word is one line with its baseline at
y 475 (at most 170 px); the art fills y 520-1357; the caption pill sits just under it (top y 1380). The hero (frame 0) is 695 px tall: two hook lines, a 750 x 230 px DNS card and six 236 x 200 px cards.

Known simplifications (flagged for review):
- The date card says 20 OCT 2025 (as PREPRODUCTION fixes it). AWS's summary dates the start 11:48 PM PDT on 19 Oct, which is 20 Oct in UTC.
- The DNS directory shows ONE focus row; the other entries are grey bars with no text, so it is a phone-book picture and not a table.
- The hostname is two lines (`dynamodb.us-east-1` / `.amazonaws.com`) because the full name does not fit at 48 px on one line.
- The 15-hour ring and counter are drawn against the whole outage (AWS: about 11:48 PM PDT on 19 Oct to about 3:01 PM PDT on 20 Oct, about 15 hours); the race is a simplified picture of the two enactors (A delayed, B first).
- In the race, the plan slip reads LIVE PLAN, NEW PLAN, OLD PLAN; after the shatter the empty slot is labelled LIVE PLAN with a cross (the plan that was in use).
- Frame 0 shows the DNS slot with the label EMPTY next to the cursor, so the empty answer is named and nothing dangles.
- The end card's lower half is empty for its first second (the staged landing of its elements, as in reels 7 and 8). The teaser is two lines ("Finale: Cloudflare, Nov 2025 / the config file that doubled") so it stays at 54 px or more.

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
python3 render/compose.py                 # out/outage-09-aws-dynamodb-dns-reel.mp4, out/contact-sheet.png, out/review/sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.
