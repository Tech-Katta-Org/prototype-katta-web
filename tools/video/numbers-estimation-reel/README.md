# Reel: "Your servers handled the average. Then dinner happened." (Numbers and estimation), v3

A vertical reel (1080x1920, 30 fps, 34.8 s: 31.2 s of voice plus a 3.6 s hold, -14.4 LUFS) for Instagram, YouTube Shorts and
LinkedIn, one idea from syllabus 01.02 `numbers-estimation`. `PREPRODUCTION.md` is the source of truth (research table,
narration, scenes, colours); the words are in `scenes.json`, the post in `POST.md`. It follows `../REEL-BRIEF.md` (attention
rules, lessons a-d) and the viral checklist in `../REEL-FACTORY.md`, and uses the engine, kit, fonts, topic chip, save prompt
and end card of `../caching-reel/` with the cover-is-frame-0 and caption-hide lessons of `../request-travels-reel/`.

**The voice is the real ElevenLabs voice (Ava).** `audio/reel.mp3` and `audio/reel.words.json` are given; never run the
stand-in voice or `prep_words.js`, never call ElevenLabs for this reel, and never commit `audio/` or `out/`. Every picture is
cued from a spoken word (`S.cue('...')`), so a new take re-times it. "our own estimates" is on screen from "A city" to the save
prompt, whenever a city number can be on screen. All city numbers are our own estimates for an imagined Uber Eats city.

```
scenes.json              narration (as in PREPRODUCTION), "display" (spoken words shown as figures: "a million" -> "1,000,000",
                         "twelve" -> "12", "thirty percent" -> "30%", "seven and nine p m." -> "7-9 PM.", "over forty" -> "40+",
                         "ten" -> "10", "over eight hundred" -> "800+", "one hundred twenty." -> "120."), hand-written caption
                         chunks (1-4 words) and the hold after the voice (3.6 s)
render/scenes/reel.js    the whole reel; every time in it is a word cue. Beat by beat:
                           0 hook     frame 0 (= the cover): topic chip, "Your servers handled the average.", a calm lilac rack and a
                                      coral wave of dots (jitter, blinking LEDs); fully on, no fade-in, no caption pill
                           1 dinner   "Then dinner happened."   the wave hits, rack flashes coral and shakes, 503 pops; kinetic DINNER
                           2 city     "A city does a million orders a day."   skyline, counter to 1,000,000 by "million", our own estimates
                           3 divide   "Divide ... about twelve a second. Easy."   / 86,400 s, rolls to about 12/s, then a 24 h chart
                                      with a flat lilac average line; kinetic EASY
                           4 spike    "thirty percent ... seven and nine p m ... over forty a second"   30%, a shaded 7-9 PM band, a
                                      coral bar grows to 41.7 (drawn to scale), hero 40+/s; the average line turns dashed
                           5 Friday   "On a Friday, double it."   the bar doubles to 83.3 (80+/s), FRI x2 tag
                           6 requests "Each order is about ten requests ... not one hundred twenty"   one order splits into 10 request
                                      chips (menu, cart, pay, track), then two bars on one scale (833 against 120), bracket "about 7x"
                           7 payoff   "Size for the peak, not the average."   the rack is rebuilt to the peak line, the wave bounces off;
                                      kinetic SIZE, PEAK, then "PEAK > AVERAGE"
                           8 save/end save prompt (bookmark fills on "before your", pill hidden), then the end card: wordmark,
                                      tech.katta.cc, "Numbers and estimation", link in bio, and the rack in the frame-0 pose (clean loop)
  engine.js, kit.js      frame engine (captions with word highlight, S.capHide, audit, lint) and drawing helpers
  common.css, fonts/     colour scheme (globe palette only), Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and render/timeline.json from the voice words and scenes.json
  render.js, compose.py  frames and audit/lint; the mux with -14 LUFS two-pass loudnorm and the contact sheet
out/                     generated, not committed: numbers-estimation-reel.mp4, cover.png (frame 0), contact-sheet.png
```

## Rebuild

From this folder (`NODE_PATH` must find `playwright`):

```sh
export NODE_PATH=$(npm root -g)
node render/prep_data.js
node render/render.js --audit             # text inside x 60-1020, y 250-1480, >= 40 px
node render/render.js --lint              # which scene is on screen over time (an EMPTY line is a dead moment)
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png (frame 0)
python3 render/compose.py                 # out/numbers-estimation-reel.mp4 (about -14 LUFS) and out/contact-sheet.png
```

To check a moment: `node render/render.js --png 0,0.5,1,2,3` writes `out/samples/`.
