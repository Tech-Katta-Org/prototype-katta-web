# Reel: "Your router can't see your order" (Networking layers), v3 attention

A vertical reel (1080x1920, 30 fps, 34.2 s with the stand-in voice) for Instagram, YouTube Shorts and LinkedIn. Frame 0 shows a
big router with a coral padlock over a blurred "POST /orders" note, the huge text "Your router can't see your order." and a
NETWORKING LAYERS topic chip above it (it docks as a small top-left label after 2.55 s and stays to the end card).
`PREPRODUCTION.md` (v3) is the source of truth; the words are in `scenes.json`, the post in `POST.md`.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), 31.6 s of voice. Every picture is cued
from a spoken word (`S.cue('...')`), so swapping in the real clip re-times it. Never commit `audio/`.

```
scenes.json              narration, display ("seven" -> 7), caption chunks, beats (cue + visual), hold after the voice (2.6 s)
render/scenes/reel.js    the whole reel, one SVG per frame
                           hook         router + padlock + blurred note, huge title, topic chip
                           "Sofia"      phone, finger taps Order, a coral envelope bursts out: labels MAC, IP (to / from), PORT, sealed flap
                           "Wi-Fi"      access point; the spotlight lights only the MAC label, the rest dims
                           "router"     spotlight jumps to the IP label; on "public" the from-address flips 192.168.1.20 -> 198.51.100.7
                           "A dozen"    the envelope hops along 12 routers; a huge TTL counts 64 -> 52 (one tick per router)
                           "so ... die" two routers and a loop; TTL 3 2 1 0; the envelope pops with a white cross
                           "Only"       the layer 7 load balancer opens the envelope, "POST /orders" slides out in white
                           split        router: block /admin with a coral cross, load balancer: block /admin ticked (white)
                           closing      save prompt with a bookmark, end card (tech.katta.cc, Networking layers, link in bio)
  engine.js, kit.js, common.css, fonts/   the shared frame engine and colour scheme (the globe's palette)
out/                     generated, not committed: network-layers-reel.mp4, cover.png (frame 0), contact-sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated and not committed.

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find
`playwright` or `playwright-core`; `CHROME_PATH` can point at an installed Chrome):

```sh
../.venv/bin/python ../standin_voice.py . --id reel   # the stand-in voice (the same call CI makes)
node render/prep_data.js
node render/render.js --audit             # every visible text inside x 60-1020, y 250-1480 and >= 40 px
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --video --jobs 3    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png
python3 render/compose.py                 # out/network-layers-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 16.5,25.9,38.9` writes `out/samples/`.

## Notes on the facts

- A Wi-Fi access point forwards by MAC address (layer 2). A router reads the IP header (layer 3) to pick the next hop and
  writes a new layer-2 header for it. A home router also does NAT: it swaps the private source address for its public one.
- Every router lowers the IP TTL by one; at zero the packet is dropped, so a packet in a loop dies. "A dozen routers" is a
  fair typical hop count (traceroute usually shows 10-20).
- An L4 load balancer reads addresses and ports; an L7 one terminates TLS and reads the HTTP request. A plain router never
  reads above layer 3 (the URL is inside TLS), so it cannot block a URL; firewalls with TLS inspection are a different device and are not claimed.
- Addresses on screen are documentation and private ranges only: 192.168.1.20, 198.51.100.7, 203.0.113.10. Uber Eats and
  Sofia are an imagined example; no traffic numbers appear, so there is no "own estimates" note.
