# Reel: "Retries can kill a slow server" (Timeouts and retries)

A vertical reel (1080x1920, 30 fps) for Instagram, YouTube Shorts and LinkedIn, one idea from the timeouts and retries
lesson: retrying right away multiplies the load on a slow server, so wait with backoff and jitter and stop after three
retries. It uses the template of `../request-travels-reel/` (frame engine, kit, colours, fonts, caption pill, end card)
with one central picture that stays on screen the whole reel. The words are in `scenes.json` (`narration`, used as
written), the post is in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), about 29.5 s of voice and
31.1 s in all. Every picture is cued from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it.
Never commit `audio/`.

The numbers are **our own estimates for an imagined example**, not Uber's: 20,000 requests a second normally, the service
handles about 40,000 when well and about 22,000 when slow, two retries per request make 60,000. The line "Our own
estimates, not Uber's." is on screen from the first number to the end card.

```
scenes.json              narration, "display" (spoken numbers shown as figures: "twenty thousand" -> "20,000"),
                         the caption chunks (1-4 words, hand-written), the hold after the voice
render/scenes/reel.js    the whole reel; every time in it is a word cue. Beat by beat:
                           hook       "Retries can turn a slow server into a dead one."   big white hook over the resting picture (phones, server box)
                           8 PM       "Eight p m."                                        small "8 PM" chip above the number slot
                           normal     "Uber Eats' restaurant service ..."                 coral request dots fall from the phones; the number counts to 20,000
                           slows      "slows down" / "time out"                           the gauge turns coral; a clock icon and "timeout" appear
                           retries    "every app retries twice, right away"               ripples on every phone, two more dots per phone, the number counts 20,000 -> 60,000
                           falls      "It falls over."                                    the cable snaps, white cross on the box, the box dims
                           backoff    "wait ... one second, then two, then four"          timeline strip: gaps of 1 s, 2 s, 4 s grow; the number glides down
                           jitter     "plus a random jitter ..."                          the retry dots stacked on each tick scatter inside the gap
                           stop       "give up after three retries"                       white end bar and the tag "max 3 retries"; the box is white again (recovered)
                           payoff     "Give a struggling server room, not more work."     big line "Give it room, not more work."
                           end card   "The full lesson is at tech dot katta dot cc."      wordmark, tech.katta.cc, "Timeouts and retries", link in bio, picture dimmed behind
  engine.js, kit.js      frame engine (captions with word highlight, audit, lint) and drawing helpers (the template's; its globe is switched off here)
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover | --audit | --lint | --video [--jobs 3]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: retries-reel.mp4, cover.png, contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated and not committed.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find
`playwright` or `playwright-core`; `CHROME_PATH` can point at an installed Chrome):

```sh
python3 ../standin_voice.py . --id reel   # the stand-in voice
node render/prep_data.js
node render/render.js --audit             # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --video --jobs 3    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png
python3 render/compose.py                 # out/retries-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 11.5,14.8,20` writes `out/samples/`.

## Notes

- The gauge shows load against what the service can handle: half full when well (20,000 of about 40,000), nearly full and
  coral once it slows (20,000 of about 22,000), full at 60,000, empty while it is down, white again after the waits.
- The retry dots on the timeline are seven example apps per retry, stacked on the tick (all together) and then scattered by
  jitter inside the gap; their positions come from a fixed pseudo-random function, so every render is identical.
- The timeline's gaps are drawn at the ratio 1 : 2 : 4.
