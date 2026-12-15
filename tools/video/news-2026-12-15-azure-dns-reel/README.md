# Reel: "Azure apps couldn't find each other" (News, DNS), v3

A vertical news reel (1080x1920, 30 fps, 34.9 s) for Instagram, YouTube Shorts and LinkedIn about the Azure DNS incident of
14 Dec 2026 (West Europe, tracking ID JR7S-M18), linked to the lesson "What happens when you type www.google.com?"
(syllabus 01.01, slug `request-travels`, the DNS step). `PREPRODUCTION.md` is the source of truth for the facts, the words,
the scenes and the colours; the v3 attention rules are in `../REEL-BRIEF.md` and `../REEL-FACTORY.md`. The words are in
`scenes.json` (`narration`, used as written), the post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 31.63 s of voice plus a 3.3 s hold, 34.93 s in all, about -14.4 LUFS.
Every picture is cued from a spoken word (`S.cue('...')`), so a new take re-times it. `audio/` is given and must not be
regenerated: never run `prep_words.js`, never call ElevenLabs for this reel. Never commit `audio/` or `out/`.

Facts: only what the status entry says (10:55 to 16:00 UTC, some DNS lookups in West Europe failed or timed out, unhealthy
resolver nodes, services that rely on DNS such as sign-in, Front Door and Databricks affected, the sick resolvers taken out
of rotation and lookups redirected to healthy resolvers in nearby regions). It is a preliminary statement; the final
post-incident review is due in about 14 days. The cache / retry / backup takeaways are general practice, not Azure's
finding. Times are UTC and say so. Example names are documentation ones only (`app.example.com`, `203.0.113.7`).

```
scenes.json              the narration, no "display" changes, the caption chunks (27, 0.56 s or longer) and the hold after the voice (3.3 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end (79 words)
render/
  scenes/reel.js         the whole reel; every time in it is a word cue. Beat by beat, with its first word and time:
                           0 hook     frame 0 (= the cover): chip NEWS · DNS, "Some Azure apps couldn’t find each other." (find coral; chip top y 312), a globe
                                      (604 px) turned to Europe, a pulsing coral ring at West Europe, three app dots joined by dashed
                                      "?" lines, "Source: Azure status, 14 Dec 2026". The chip docks top-left at 2.6 s; the hook leaves at 3.5 s
                           1 clock    "For about five hours"        3.60  UTC counter 10:55 -> 16:00, lands on "hours" 4.48 (lilac, not coral: 16:00 is the mitigation time), label "14 Dec · UTC"
                           2 lookups  "some DNS lookups in West Europe failed"   5.24  resolver box (DNS 5.40), lookups out (5.92),
                                      tag "intermittent · some customers" from 5.24, WEST EUROPE (6.40), two apps fail with coral crosses and the kinetic SOME FAILED on "failed" 7.12, one gets through
                           3 name     "And every call starts with one: turn a name into an address"   8.04  phone-book card,
                                      app.example.com -> 203.0.113.7 typed on "address" 11.44, a call arrow to a server
                           4 no call  "No address, no call."   12.40  address goes blank and coral, NO ADDRESS (12.40), = NO CALL (13.36),
                                      the call arrow snaps on "call" 13.60
                           5 stumble  "So Microsoft sign-in, Front Door and Databricks stumbled too."   14.48  three tiles chained to the
                                      resolver tip on their words: sign-in 15.28, Front Door 16.00, Databricks 16.80; shake on "stumbled" 17.36
                           6 re-route "Azure pulled the sick resolvers out and sent lookups to healthy ones nearby."   18.68  the coral
                                      resolver slides out on "out" 20.16, two lilac nearby resolvers pop, lookups re-route (20.88),
                                      checks on "healthy" 21.36, ring on "nearby" 22.0
                           7 lesson   "The lesson: DNS is a dependency."   22.96  DNS box (24.0), app (24.64), a chain draws,
                                      = DEPENDENCY on "dependency" 25.33
                           8 chips    "Cache it, retry it, have a backup."   chips pop on Cache 26.16 / retry 26.96 / backup 28.16 and stay until the save cut at 28.87
                           9 save, end "Save this before your next system design interview."   28.87  bookmark, four lines (caption pill
                                      hidden); end card at 32.43: wordmark, tech.katta.cc, "How a request travels", link in bio, and the
                                      globe + marks in the frame-0 pose, so the loop is a clean cut
  engine.js, kit.js      frame engine (globe, tracks, captions with word highlight, audit, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
  vendor/                d3-geo, topojson and the world land outline (for the globe)
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the
                         79 words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: news-2026-12-15-azure-dns-reel.mp4, cover.png, contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).

## Colours and rules

Coral is the failure (failed lookups, the sick resolver, the stumbling services); lilac `#E8D2FF` and periwinkle are healthy
and the fix; white is neutral; the background is the site's dark theme. The globe is the one object that carries the reel:
bright in the hook and the clock, dimmed behind the diagrams, hidden during the save prompt, back in the frame-0 pose on the end card.

Checked every frame: all art stays at least 24 px above the caption pill (top y 1331), nothing important sits in the right
150 px or the bottom 350 px, labels are at least 48 px, the hero (every diagram element: resolver box 760 px, phone-book card 780, tiles 700, chips 780, nearby resolvers 410 each as a pair) is at least 600 px wide, kinetic words leave in 4 frames or
fewer, and the top zone is never empty for more than about 0.3 s.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find
`playwright` or `playwright-core`; `CHROME_PATH` can point at an installed Chrome):

```sh
export NODE_PATH=$(npm root -g)
node render/prep_data.js
node render/render.js --audit             # every visible text inside x 60-1020, y 250-1480 and >= 48 px
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png (frame 0)
python3 render/compose.py                 # out/news-2026-12-15-azure-dns-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.
