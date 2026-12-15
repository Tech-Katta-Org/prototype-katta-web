# Reel: "Sofia's receipt changed" (Data modelling), v3

A vertical reel (1080x1920, 30 fps, 33.2 s: 30.0 s of voice plus a 3.2 s hold, -14.1 LUFS) for Instagram, YouTube Shorts and
LinkedIn, one idea from syllabus 01.04 `data-modelling`: an order that stores a link to the menu item instead of the price
paid, so a menu edit rewrites last week's receipt, and the fix (copy the price into the order at checkout). `PREPRODUCTION.md`
is the source of truth (research table, narration, scenes, colours); the words are in `scenes.json`, the post in `POST.md`.
It follows `../REEL-BRIEF.md` (attention rules, lessons a-d) and the viral checklist in `../REEL-FACTORY.md`, and uses the
engine, kit, fonts, topic chip, save prompt and end card of `../numbers-estimation-reel/` with the cover-is-frame-0 and
caption-hide lessons of `../request-travels-reel/`. It continues Joe's Pizza ($14 to $16) from `../caching-reel/`.

**The voice is the real ElevenLabs voice (Ava).** `audio/reel.mp3` and `audio/reel.words.json` are given; never run the
stand-in voice or `prep_words.js`, never call ElevenLabs for this reel, and never commit `audio/` or `out/`. Every picture is
cued from a spoken word (`S.cue('...')`), so a new take re-times it. "an imagined example" is the receipt's footer from frame 0
to "Today"; Joe's Pizza and its prices are made up.

```
scenes.json              narration (as in PREPRODUCTION), "display" (spoken words shown as figures: "fourteen dollars." -> "$14.",
                         "sixteen," -> "$16,", "sixteen" -> "$16"), hand-written caption chunks (1-4 words) and the hold after the voice (3.2 s)
render/scenes/reel.js    the whole reel; every time in it is a word cue. Beat by beat:
                           0 hook      frame 0 (= the cover): DATA MODELLING chip, "Sofia's receipt changed." (changed coral) and a 680 px
                                       receipt (Joe's Pizza, Margherita, $14.00) struck out in coral with a coral $16.00 under it (a price edit), tremble; the headline stays to "paid", the edit leaves on "a week"; fully on, no
                                       fade-in, no caption pill
                           1 paid      "a week after she paid"   PAID FRI stamp lands on "paid", the headline leaves and the calendar chip comes in (FRI, then NEXT FRI)
                           2 $14       "Last Friday, her pizza cost fourteen dollars."   chip flips to LAST FRI; white ring on the price and
                                       kinetic $14 on "fourteen"
                           3 menu      "Today the restaurant raised it to sixteen"   the menu tablet slides in; its price flips $14 -> $16 (coral)
                                       on "sixteen"
                           4 wrong     "and her old receipt now says sixteen too."   the receipt flips to $16.00 on "sixteen", coral shake;
                                       kinetic WRONG on "too"
                           5 x-ray     "Why? The order didn't store a price. It stored a link to the menu item,"   kinetic WHY?, a scan
                                       turns the receipt into the orders row card (id 812, item_id 42, price none; NO PRICE), then a dashed
                                       lilac link to menu_items (id 42, Margherita, $16; LINK)
                           6 moved     "and the menu moved."   menu price $16 -> $18 -> $16, coral dots run up the link, and the
                                       "receipt: $x" pill follows it
                           7 fix       "The fix: copy the price into the order the moment she pays."   THE FIX, COPY IT; a camera flash copies
                                       price_paid $14.00 into the order on "price", a lilac lock closes on "pays"
                           8 split     "A menu price can change. A receipt never should."   whip pan to a split screen: the menu tablet
                                       keeps changing, the locked receipt stays $14.00; kinetic RECEIPT = HISTORY
                           9 save/end  save prompt (bookmark fills on "before your", pill hidden), then the end card: wordmark,
                                       tech.katta.cc, "Data modelling", link in bio, and the receipt in the frame-0 pose (clean loop)
  engine.js, kit.js      frame engine (captions with word highlight, S.capHide, audit, lint) and drawing helpers
  common.css, fonts/     colour scheme (globe palette only), Instrument Sans, Geist Mono (vendor/ is the engine's globe data, unused here)
  prep_data.js           builds render/data.js and render/timeline.json from the voice words and scenes.json
  render.js, compose.py  frames and audit/lint; the mux with -14 LUFS two-pass loudnorm and the contact sheet
out/                     generated, not committed: data-modelling-reel.mp4, cover.png (frame 0), contact-sheet.png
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
python3 render/compose.py                 # out/data-modelling-reel.mp4 (about -14 LUFS) and out/contact-sheet.png
```

To check a moment: `node render/render.js --png 0,0.5,1,2,3` writes `out/samples/`.
