# Reel: "287 IndiGo flights cancelled. The cause was Azure." (News reel, recovery)

A vertical reel (1080x1920, 30 fps, 36.9 s) for Instagram, YouTube Shorts and LinkedIn about the Azure Storage outage of
13-14 Dec 2026 (status history tracking ID YG6T-SK8, a preliminary statement) and the IndiGo cancellations it caused. It is a news reel and is
**not** part of the "Biggest outages ever" series: a chip "NEWS · RECOVERY" sits where the series tag would, and the end card has no part number.
It is built like reel 9 (`../outage-09-aws-dynamodb-dns-reel`): same render engine, palette, helpers (`render/scenes/outage.js` is a byte-for-byte copy;
this reel uses its motion helpers, kinetic words and drawing parts, not its series tag or end card) and the same accepted layout. `PREPRODUCTION.md` is the source of truth for the facts, the words and the scene table;
the craft rules are in `../REEL-BRIEF.md`. The words are in `scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 35.7 s of voice plus a 1.2 s hold, 36.9 s in all, -14.3 LUFS integrated. Every picture is
cued from a spoken word (`S.cue('...')`). `audio/` is given and must not be regenerated: never run `prep_words.js`, never call ElevenLabs for
this reel. Never commit `audio/` or `out/`.

Facts: only Azure's status history entry (see the PREPRODUCTION table) and the IndiGo figures. "IndiGo" and "Microsoft Azure" are plain text: no logo and no airline livery are drawn; the planes, the
departures board (flight numbers are the placeholder "XX nnn"), the cloud and the passenger icons are generic. No engineer named, no mocking.

```
scenes.json              the narration, the caption chunks (34) and the hold after the voice (1.2 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end (the provider merged "287" into "IndiGo")
render/
  scenes/outage.js       shared with the outage reels (unchanged): palette, motion helpers, kinetic words, cloud, person
  scenes/reel.js         this reel; every time in it is a word cue. Beat by beat:
                           0 hook     frame 0 (= the cover): chip NEWS · RECOVERY, "287 flights" (coral) "cancelled", "The cause: Azure", the hero (668 px tall): a departures
                                      board with three CANCELLED rows pulsing coral over a cloud rack AZURE STORAGE with a blinking warning; the source tag; gone at 0.8 s
                           1 cancelled  the board (5 rows) flips row by row to CANCELLED; the 287 counter lands at 1.05 s (the number is also in the hook from frame 0); "cancelled" 2.24 kinetic CANCELLED, ring
                           2 passengers "Over" a crowd of 32 passenger icons pops in; the 51,000+ counter lands on "passengers"; "hit" turns the crowd coral
                           3 cause    "The cause" IndiGo's tile (CHECK-IN, BOOKING) over a ghost cloud; "It was" cables run down; "Microsoft Azure" the cloud lands; "outage" it turns coral, cables snap
                           4 agent    "Sunday" clock 22:50 IST · SUN and a rack of four servers; "agent" HOST AGENT chips land; "kept" they crash, restart and run in a loop; kinetic CRASHING
                           5 stack    "The servers" four tiers; "dark" STORAGE goes dark; "went/with/them" VIRTUAL MACHINES, DATABASES, APPS turn coral bottom-up
                           6 fix      "1:41" clock 01:41 IST MON; the fix card (clear agent state, restart agent, reset server health); a white check on "fix"
                           7 hand     "But" the button RUN ON ALL SERVERS over a grid of 30 servers; "permission" the PERMISSION DENIED stamp; "so" the clock 01:41 to 05:16 (runs over "three and a half hours")
                                      and one hand fixes two servers (7 %) on "fixed" and "servers"; "by hand" it rests on the third
                           8 lesson   "The lesson" two lilac cards (PRACTISE RECOVERY, CHECK PERMISSIONS); "need" the button works; "them" the whole grid flips at once
                           9 end card "Follow": wordmark, "Follow for more outages, explained", a small copy of the frame-0 hero, Follow pill, tech.katta.cc, the source tag
  engine.js, kit.js      frame engine (captions with word highlight, audit incl. drawn art, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS), muxes, writes the contact sheet (every 2 s) and the review sheet (every 1 s)
out/                     generated, not committed: news-2026-12-16-azure-indigo-reel.mp4, cover.png, contact-sheet.png, review/sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).

## Colours and rules

Coral is failure (CANCELLED, the crashed agents, the down servers, the stamp); lilac `#E8D2FF` and periwinkle are healthy and the fix; white is the check and the neutral. No green: the "green check" of the
PREPRODUCTION table is a white check, and fixed servers are lilac (palette rule 23). Checked every 0.1 s by `--audit`: every visible text is inside x 60-1020, y 250-1480 and at least 48 px,
and every drawn shape stays out of the right 150 px, the top 250 px and at least 24 px above the caption pill. Layout (as reels 7 to 9): the kinetic word is one line with its baseline at y 475 (at most 170 px);
the art fills y 520-1357; the caption pill sits just under it (top y 1380). The hero is 668 px tall; chips are at least 75 px tall.

Known simplifications (flagged for review):
- The provider merged the spoken "287" into "IndiGo" (0.24-1.76 s), so the 287 is on screen from frame 0 (the hook) and the board counter climbs 0 to 287 between 0.78 s and 1.05 s, not on "cancelled" as the PREPRODUCTION table says; "cancelled" (2.24 s) gets the kinetic word, a ring and a shake.
- The hook is gone at 0.8 s (24 frames) so the counter can land by about 1 s.
- The 30-server grid and the "7 % OF SCALE UNITS" bar are a picture of the status page's 7 %: two of 30 servers fixed by the hand (6.7 %); the bar label counts 0 %, 3 %, 7 % as they are fixed. The clock 01:41 to 05:16 follows the status page's IST times.
- The 22:50 IST clock is 17:20 UTC on the status page; 01:41 IST is 20:11 UTC; 05:16 IST is 23:46 UTC.
- The end card's hero copy has no text (the 48 px floor), so the cloud has no label there. The end card's lower area (below y 1400) is empty, as in the outage reels.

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
python3 render/compose.py                 # out/news-2026-12-16-azure-indigo-reel.mp4, out/contact-sheet.png, out/review/sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 2.3,15.1,24.5,28.7` writes `out/samples/`.
