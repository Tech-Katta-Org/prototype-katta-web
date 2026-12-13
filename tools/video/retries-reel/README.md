# Reel: "Which computer answers when you open Google?" (How a request travels)

A vertical reel (1080x1920, 30 fps) for Instagram, YouTube Shorts and LinkedIn, one idea from the lesson
"What happens when you type www.google.com?" (syllabus 01.01, slug `request-travels`). It reuses the first video's
globe, its colours and its front-door shape, and nothing else of that video. The words are in `scenes.json`
(`narration`, used as written), the post is in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`). The stand-in speaks faster than
the real voice will, so the reel is about 30.6 s now and will be nearer 35 s with the real voice. Every picture is cued
from a spoken word (`S.cue('…')`), so swapping in the real clip re-times it. Never commit `audio/`.

```
scenes.json              the narration, "display" (spoken words shown as figures: "sixty-three milliseconds," -> "63 ms,"),
                         the caption chunks (1-4 words, hand-written) and the length of the hold after the voice
audio/reel.mp3           the voice-over (stand-in now); audio/reel.words.json has every word's start and end
render/
  scenes/reel.js         the whole reel; every time in it is a word cue. Beat by beat, with its words:
                           hook       "Which computer answers when you open Google?"  big white hook over a turning globe, no caption
                           Sydney     "Sofia is in Sydney."                           the globe turns to Sydney: coral dot, name tag
                           Singapore  "Google has a data center in Singapore."        grey dot and tag
                           63 ms      "Even at the speed of light ... there and back" a coral dot crawls a dashed arc out, a white one
                                                                                       returns, the number counts to 63 ms
                           7 ms       "But in our own test, Google said hello in seven."  bars on one scale: 63 ms against a huge 7 ms
                           snap       "Nothing an ocean away can reply that fast."    the long arc snaps, white cross, dims
                           front door "So who answered? A front door."                a lilac door opens beside the dot; coral out, white back
                           the world  "Google keeps them near its users, all over the world."  the globe turns, lilac door dots light up
                                                                                       (examples only, labelled "example places")
                           payoff     "Now you know: the fastest trip is the short one."  the short loop beside the dot
                           end card   "The full lesson is at tech dot katta dot cc."  wordmark, tech.katta.cc, lesson name, link in bio,
                                                                                       the globe back in its first-frame pose (the loop)
  engine.js, kit.js      frame engine (globe, tracks, captions with word highlight, audit, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
  vendor/                d3-geo, topojson and the world land outline (for the globe)
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover | --audit | --lint | --video [--jobs 3]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: request-travels-reel.mp4, cover.png, contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated and not committed.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find
`playwright` or `playwright-core`; `CHROME_PATH` can point at an installed Chrome, with none set the Chromium that
Playwright installed is used, as in CI):

```sh
python3 ../standin_voice.py . --id reel   # the stand-in voice (the same call CI makes)
node render/prep_data.js
node render/render.js --audit             # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --video --jobs 3    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png
python3 render/compose.py                 # out/request-travels-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.

## Hooks

Three hooks of different kinds were scored (guide 9.2): true as written, understood with no context, opens a question
the reel answers, under 3 s spoken. The first is the one in the reel; the other two are unused.

| Kind | Hook | True | No context | Opens a question | Under 3 s | Result |
|---|---|---|---|---|---|---|
| Familiar question | "Which computer answers when you open Google?" | pass | pass | pass | pass (7 words) | pass: used |
| Surprising number | "Google answered in seven milliseconds. How?" | pass (as measured in our own test) | pass | pass | pass (6 words) | pass, unused: it names the number early, so the 63 ms comparison loses its surprise |
| Contradicts habit | "The computer that answers you isn't far away." | pass | pass | fail (it gives the answer away) | borderline (8 words) | fail, unused: better as the payoff line of a re-cut |

## Notes on the facts

- 63 ms is the round trip for light in a glass cable over about 6,300 km, Sydney to Singapore, at about two thirds of
  the speed of light: a floor, not a measurement. The picture says "at best, for light in a glass cable".
- 7 ms is what our own test measured from our desk. The first video says "about seven"; this reel's words say "seven".
- The lilac door dots are examples placed to show "all over the world"; they are not Google's real locations and carry
  no names.
