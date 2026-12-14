# Reel: "Google answered in 7 ms. Physics says it can't." (How a request travels), v3

A vertical reel (1080x1920, 30 fps, about 33 s) for Instagram, YouTube Shorts and LinkedIn, one idea from the lesson
"What happens when you type www.google.com?" (syllabus 01.01, slug `request-travels`). It keeps the first video's globe,
arcs, front door and colours, and follows `PREPRODUCTION.md` (the source of truth for words, scenes and colours) with the
v3 attention rules of `../REEL-BRIEF.md` (lessons a-d) and the viral checklist of `../REEL-FACTORY.md`. The words are in
`scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 29.88 s of voice plus the 3.6 s hold, 33.5 s in all, -14.3 LUFS. Every picture is cued
from a spoken word (`S.cue('...')`), so a new take re-times it. Never commit `audio/` or `out/`.

```
scenes.json              the narration, "display" (spoken words shown as figures: "seven milliseconds." -> "7 ms.",
                         "six thousand three hundred kilometres" -> "6,300 km", "sixty-three milliseconds," -> "63 ms,"),
                         the caption chunks (1-4 words, hand-written) and the hold after the voice (3.6 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end
render/
  scenes/reel.js         the whole reel; every time in it is a word cue. Beat by beat, with its words:
                           0 hook      frame 0 (= the cover): topic chip, "Google answered in 7 ms." (7 ms coral), a stopwatch frozen
                                       at 7 ms over the globe, "our own test". Fully on at t = 0, no fade-in, no caption pill
                           1 physics   "Physics says it can't."   kinetic IMPOSSIBLE? with a short shake; the chip docks top-left;
                                                                   the globe starts turning toward Australia
                           2 Sydney    "Sofia, in Sydney, opens Google."   coral dot, "Sydney" tag, a phone with a G search bar tapped;
                                                                   kinetic SYDNEY, then GOOGLE
                           3 Singapore "Google has a data center in Singapore, 6,300 km away."   grey data-center box, tag, a dashed arc
                                                                   with a ruler (ticks) and a big counter up to 6,300 km
                           4 63 ms     "Light in a fibre cable needs at least 63 ms, there and back."   coral pulse out, white back, a
                                                                   counter 0 -> 63 ms in step with it; "at least, at the speed of light in glass"
                           5 who?      "So who replied in 7 ms?"   two bars on one scale (63 ms against a tiny 7 ms), "our own test",
                                                                   a big coral "?"; the globe shrinks and dims under them
                           6 door      "A front door: an edge server Google keeps right in Sydney."   the long arc snaps (white cross), a
                                                                   lilac door opens beside Sydney, "edge server, Sydney", a short coral-out /
                                                                   white-back loop and a counter 0 -> 7 ms (repeats)
                           7 payoff    "The fastest trip is the short one."   the globe pulls back, lilac door dots ripple out from
                                                                   Sydney (examples only), kinetic SHORT TRIP
                           8 save, end "Save this before your next system design interview."   bookmark drops in, four lines; then the end
                                                                   card: wordmark, tech.katta.cc, "How a request travels", link in bio,
                                                                   and the globe + stopwatch in the frame-0 pose, so the loop is a clean cut
  engine.js, kit.js      frame engine (globe, tracks, captions with word highlight, audit, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
  vendor/                d3-geo, topojson and the world land outline (for the globe)
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 3]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: request-travels-reel.mp4, cover.png, contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated and not committed.

## What v3 changed (and why)

- **Topic chip (lesson d):** `HOW A REQUEST TRAVELS`, lilac on indigo, two lines at 64 px at frame 0 (one line would be about
  940 px wide and reach into the right 150 px). It lifts into a one-line 42 px label top-left at about 2.6 s.
- **The cover is frame 0** (`render.js --cover` now seeks t = 0 with no cover layout): chip, hook and stopwatch are final
  from the first frame.
- **Layout rules:** the globe is at least 600 px across in every beat and every pose keeps `cy + 1.03 r <= 1306`, so art clears the caption pill (y 1331) by 24 px;
  nothing that matters sits in the right 150 px (x > 930) or the bottom 350 px (y > 1570).
- **Pacing:** a new word, number or motion on a cue about every 1.5 s (the numbers count with the voice, the kinetic words
  slam in on their word). `--lint` shows no empty moment.
- **The loop:** the end card keeps the globe and stopwatch in the frame-0 pose (same place, same turn), so the last frame
  cuts cleanly into frame 0.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find
`playwright` or `playwright-core`; `CHROME_PATH` can point at an installed Chrome, with none set the Chromium that
Playwright installed is used, as in CI):

```sh
export NODE_PATH=$(npm root -g)
node render/prep_data.js
node render/render.js --audit             # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --video --jobs 3    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png (frame 0)
python3 render/compose.py                 # out/request-travels-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.

## Hooks

The hook is "Google answered in 7 ms. Physics says it can't." (from `PREPRODUCTION.md`): a surprising number plus a
contradiction. Guide 9.2 checks: true as written (7 ms is our own test, 63 ms is a physical floor), understood with no
context, opens a question the reel answers ("who replied?"), under 3 s spoken (about 3.6 s for both sentences; the first
alone is 2.1 s and the chip, number and stopwatch carry the story muted). The first v1 hook, "Which computer answers when
you open Google?", is the alternative for a trial reel.

## Notes on the facts

- 63 ms is the round trip for light in a glass cable over about 6,300 km, Sydney to Singapore, at about 200,000 km/s
  (refractive index about 1.47): 2 x 6,300 / 200,000 s. A floor, not a measurement (real cable paths are longer); the
  picture says "at least, at the speed of light in glass".
- 7 ms is what our own test measured from our desk, and is marked "our own test" on the stopwatch, on the bars and on the
  counter. Who answered: Google's edge (a front-end server near users), per Google Cloud's docs on its edge network.
- The lilac door dots are examples placed to show "doors near everyone"; they are not Google's real locations and carry no
  names ("example places").
