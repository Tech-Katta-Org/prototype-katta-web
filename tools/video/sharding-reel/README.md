# Reel: "Four shards, one still melts" (Sharding)

A vertical reel (1080x1920, 30 fps) for Instagram, YouTube Shorts and LinkedIn, one idea from the sharding lesson:
splitting a database four ways does not help if one shard still gets too many writes. It uses the template of
`../request-travels-reel/` (frame engine, kit, colours, fonts, caption pill, end card) with one central picture that
stays on screen the whole reel. The words are in `scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), about 27.5 s of voice and
29.1 s in all. Every picture is cued from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it.
Never commit `audio/`.

The numbers are **our own estimates for an imagined example**, not Uber's: 30,000 writes a second, one database
handles 10,000, New York 40% / Chicago 25% / LA 20% / Miami 15% (12,000 / 7,500 / 6,000 / 4,500), a hash gives 7,500 each.
The line "Our own estimates, not Uber's." is on screen from the first number to the end card.

```
scenes.json              narration, "display" (spoken numbers shown as figures: "thirty thousand" -> "30,000"),
                         the caption chunks (1-4 words, hand-written), the hold after the voice
render/scenes/reel.js    the whole reel; every time in it is a word cue. Beat by beat:
                           hook       "Split a database four ways, and one shard can still melt."  big white hook over the resting picture
                           count      "Uber Eats takes thirty thousand order writes a second."     the big number counts to 30,000, the bar overshoots the limit (coral above it)
                           limit      "One database handles ten thousand."                         the limit tag lights up
                           split      "So we split orders across four shards."                     one database becomes four, each with a bar and the same limit line
                           by city    "Split by city, and New York's shard gets forty percent: twelve thousand writes."  bars rise to the shares; New York crosses the line
                           melts      "It melts."                                                  New York's feed line snaps, white cross
                           by hash    "Split by a hash of the order id, and each shard gets seventy-five hundred."  labels hash 0-3, four even white bars under the line
                           payoff     "Before you shard, ask where the writes land."               the line "Where do the writes land?"
                           end card   "The full lesson is at tech dot katta dot cc."               wordmark, tech.katta.cc, "Sharding", link in bio, shards dimmed behind
  engine.js, kit.js      frame engine (captions with word highlight, audit, lint) and drawing helpers (the template's; its globe is switched off here)
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover | --audit | --lint | --video [--jobs 3]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: sharding-reel.mp4, cover.png, contact-sheet.png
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
python3 render/compose.py                 # out/sharding-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 6,16.9` writes `out/samples/`.

## Notes

- The bar scale doubles when the database splits (30,000 fills one bar; 15,000 fills a shard's bar) so the 10,000 line
  stays readable; the number inside each shard says the true figure.
- "hash 0" to "hash 3" are the four buckets a hash modulo four gives; the shares stay 25% each.
- A failure is a snapped line plus a white cross (guide section 3.4); coral is only used for the writes and the part of
  a bar above the limit.
