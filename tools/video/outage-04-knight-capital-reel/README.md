# Reel: "$460 million lost in 45 minutes" (Biggest outages ever, 4/10)

A vertical reel (1080x1920, 30 fps, 29.7 s) for Instagram, YouTube Shorts and LinkedIn about the Knight Capital trading loss of
1 August 2012. It is part 4 of the 10-part "Biggest outages ever" series and is built like reel 3 (`../outage-03-aws-s3-reel`): the same
series tag, end card, date card, palette and helpers (`render/scenes/outage.js` is a byte-for-byte copy). `PREPRODUCTION.md` is the source
of truth for the facts, the words and the scene table; the craft rules are in `../REEL-BRIEF.md`. The words are in `scenes.json`
(`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 28.56 s of voice plus a 1.2 s hold, 29.73 s in all, -14.2 LUFS integrated. Every picture
is cued from a spoken word (`S.cue('...')`). `audio/` is given and must not be regenerated: never run `prep_words.js`, never call
ElevenLabs for this reel. Never commit `audio/` or `out/`.

Facts: only the SEC order against Knight Capital Americas LLC (Release No. 70694, 16 Oct 2013), as listed in the PREPRODUCTION table. The
art is generic: BUY / SELL chips (no tickers), server tiles labelled NEW / OLD, a code panel and a flag toggle; none is Knight's real
system. "9:30 AM" is the market's opening time. No mocking of Knight or the technician.

```
scenes.json              the narration, the caption chunks (24) and the hold after the voice (1.2 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end
render/
  scenes/outage.js       shared with reels 1 to 3 (unchanged): series tag (4/10), end card, date card, palette, motion helpers
  scenes/reel.js         this reel; every time in it is a word cue. Beat by beat, with its first word and time:
                           1 hook     frame 0 (= the cover): series tag, "$460 MILLION in 45 minutes" (number coral), a hero card with the
                                      loss counter "-$460M" at its final value over a falling chart that ticks from the first frame;
                                      "lost" 0.88 the card turns coral, "million" 1.60 the counter lands with a bump, "dollars" 3.12 a
                                      stopwatch hand sweeps and lands 45 on "45" 4.00, "minutes" 4.64 the unit
                           2 date     "August" 5.52, the day 1 slams in on "1," 5.92, "2012" 6.56, tag "9:30 AM · market open"
                           3 deploy   "Knight" 7.84 the label, "Capital" 8.08 eight server tiles (2 x 4), "code" 9.04 the new code lands on
                                      servers 1-7 one by one (NEW + white check), server 8 gets none
                           4 missed   "One" 10.96 server 8's outline turns coral and pulses, "missed" 11.84 it says OLD and shakes,
                                      the label becomes "NEW CODE ON 7 OF 8"
                           5 flag     "It still" 12.64 zoom into server 8, "old" 13.36 the dusty "OLD, DEAD CODE" panel, "dead" 13.96 the
                                      toggle (FLAG, off), "reused" 15.12 REUSED FLAG, "woke" 16.08 it flips on and the code lights coral
                           6 orders   "sent" 17.20 BUY / SELL chips fall from server 8 faster and faster; "about" the counter, "million"
                                      18.24 it lands 4M+; "trades" the label TRADES NOBODY WANTED
                           7 lesson   "The lesson" 20.56 eight tiles and the old block; "Automate" 21.60 the chip, "deploys" 21.92 all eight
                                      tick together and 8/8 lands; "delete" 22.96 the old block is selected, "code" 23.64 it dissolves
                           8 end card "That's part" 24.40: PART 4/10, "Next: GitLab deleted its own database", a small copy of the
                                      frame-0 counter and chart, "Follow for part 5", tech.katta.cc
  engine.js, kit.js      frame engine (captions with word highlight, audit incl. drawn art, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the
                         words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: outage-04-knight-capital-reel.mp4, cover.png, contact-sheet.png, review/sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).

## Colours and rules

Coral is failure (the loss, the missed server, the woken dead code, the unwanted orders); lilac `#E8D2FF` and periwinkle are healthy and
the fix (the NEW servers, the automated deploy); white is the good state (checks). Checked every 0.1 s by `--audit`: every visible text is
inside x 60-1020, y 250-1480 and at least 48 px, and every drawn shape stays out of the right 150 px, the top 250 px and at least 24 px
above the caption pill. Heroes are 750 px wide (x 165-915); art reaches y 1260-1280. Labels sit inside their tiles with at least 22 px of padding.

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
python3 render/compose.py                 # out/outage-04-knight-capital-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.
