# Reel: "One line of code took Cloudflare down" (Biggest outages ever, 6/10)

A vertical reel (1080x1920, 30 fps, 33.0 s) for Instagram, YouTube Shorts and LinkedIn about the Cloudflare outage of 2 July 2019.
It is part 6 of the 10-part "Biggest outages ever" series and is built like reel 5 (`../outage-05-gitlab-reel`): the same series tag, end
card, date card, palette and helpers (`render/scenes/outage.js` is a byte-for-byte copy). The globe vendor files (`render/vendor/`) and
`render/index.html` come from reel 2 (`../outage-02-facebook-reel`). `PREPRODUCTION.md` is the source of truth for the facts, the words and
the scene table; the craft rules are in `../REEL-BRIEF.md`. The words are in `scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 31.8 s of voice plus a 1.2 s hold, 33.0 s in all, -14.5 LUFS integrated. Every picture is
cued from a spoken word (`S.cue('...')`). `audio/` is given and must not be regenerated: never run `prep_words.js`, never call ElevenLabs for
this reel. Never commit `audio/` or `out/`.

Facts: only Cloudflare's own postmortem of 2 July 2019 (see the PREPRODUCTION table). The art is generic: a code card with the regex
fragment the postmortem prints (`.*(?:.*=.*)`), a globe of server dots, a FIREWALL RULES card, a generic sample input, six gauges, a
"502 Bad Gateway" window, a fan of server dots. No logo, no engineer named, no mocking.

```
scenes.json              the narration, the caption chunks (26) and the hold after the voice (1.2 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end
render/
  scenes/outage.js       shared with reels 1 to 5 (unchanged): series tag (6/10), end card, date card, palette, motion helpers
  scenes/reel.js         this reel; every time in it is a word cue. Beat by beat, with its first word and time:
                           1 hook     frame 0 (= the cover): series tag, "1 line took Cloudflare down" ("1 line" coral), a turning globe of server
                                      dots (about 40 % coral at frame 0, the rest turn coral in a west-to-east sweep) and the hero code card with the
                                      coral regex line; "worldwide" 2.40 the kinetic WORLDWIDE
                           2 date     "July" 3.68 the month, the day 2 slams in 0.2 s later, "2019" 4.16 the year, tag 13:42 UTC
                           3 rule     "Engineers" 5.60 the FIREWALL RULES card and the engineer, "pushed" 6.24 a NEW RULE chip flies up and grows into
                                      the card's new row, "new" 6.72 the kinetic NEW RULE
                           4 regex    "Inside" 8.44 the regex (mono 88 px), the sample input `x=xxxxxxxxxx` and a calm cursor scan (steps 1 to 12),
                                      "backtracked" 10.52 the cursor keeps jumping back (each cycle 20 % faster, coral loop arcs) and the step counter
                                      explodes, landing on 1M+ just after the second "again" 12.16
                           5 CPU      "Every" 13.12 six gauges, "hit" 14.88 every needle swings to the stop, the number lands on 100% inside
                                      the word "100%", "CPU" 15.84 the chip turns coral and the kinetic 100% CPU
                           6 errors   "Sites" 17.44 a browser window loading, "showed" 17.76 it shows 502 Bad Gateway and a 60-minute stopwatch
                                      starts counting, "27" 18.88 the number lands on 27 (just after the word starts), "minutes" 19.44 MIN;
                                      "because" 20.16 thirteen server dots, "rule" 20.56 the NEW RULE chip, "went" 20.88 a line grows to every
                                      dot at once, "once" 21.92 all dots turn coral together
                           7 lesson   "The lesson" 22.84 the kinetic THE LESSON over the still-coral fan, "Test" 23.92 the WORST-CASE INPUT TEST
                                      card (the regex, a stopwatch from "worst-case" 24.40, a white check after "input"), "roll" 25.84 the STAGED
                                      ROLLOUT card lights 1 server, "out" 26.08 a few, "slowly" 26.40 all eight with checks
                           8 end card "That's part" 27.56: PART 6/10, "Next: one setting broke Reddit, Amazon and gov.uk", a small copy of the
                                      frame-0 hero (code card over a ring of coral dots), "Follow for part 7", tech.katta.cc
  engine.js, kit.js      frame engine (captions with word highlight, globe, audit incl. drawn art, lint) and drawing helpers
  vendor/                d3-geo, topojson and the land outline for the globe (from reel 2)
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the
                         words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: outage-06-cloudflare-regex-reel.mp4, cover.png, contact-sheet.png, review/sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).

## Colours and rules

Coral is failure (the regex line, the climbing steps, the 100% gauges, the 502, the failed servers); lilac `#E8D2FF` and periwinkle are healthy
and the fix; white is the good state (the check, the lit servers). The 502 is coral on the dark card, never red. Checked every 0.1 s by
`--audit`: every visible text is inside x 60-1020, y 250-1480 and at least 48 px, and every drawn shape stays out of the right 150 px, the top
250 px and at least 24 px above the caption pill (the globe layer is exempt; its dots are not drawn below y 1240). The hero code card is 640 px
wide; art reaches y 1290. The regex is mono at 64 px (hero), 88 px (beat 4) and 72 px (lesson).

Known simplifications (flagged for review): the step counter is drawn as 12 steps for the calm scan and 1M+ at the end (illustrative, the
postmortem gives no step count); the sample input is generic; the globe's server dots are generic big-city places, not Cloudflare's real
sites; the 60-minute dial shows 27 minutes as the postmortem's "about 27 minutes" of impact.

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
python3 render/compose.py                 # out/outage-06-cloudflare-regex-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.
