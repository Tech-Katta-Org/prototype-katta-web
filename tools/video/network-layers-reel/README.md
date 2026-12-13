# Reel: "Which layers does each machine read?" (Networking layers)

A vertical reel (1080x1920, 30 fps, about 46.6 s) for Instagram, YouTube Shorts and LinkedIn. It follows one request,
hop by hop, and shows which layers each machine reads. The OSI reel covers what each layer adds; this one covers who
reads what. `PREPRODUCTION.md` is the source of truth (research, narration, scene table, colours). The words are in
`scenes.json` (`narration`, used as written), the post is in `POST.md`. It replaces the first, too shallow "four
envelopes" version of this folder.

**The voice is a stand-in for now** (Kokoro, `../standin_voice.py`; `audio/STANDIN.txt`), about 45 s of voice and 46.6 s
with the hold; the real voice will be a little longer. Every picture is cued from a spoken word (`S.cue('...')`), so
swapping in the real clip re-times it. Never commit `audio/`.

```
scenes.json              the narration, the caption chunks (1-4 words, hand-written), "display" (T-T-L is shown as TTL) and the hold
audio/reel.mp3           the voice-over (stand-in now); audio/reel.words.json has every word's start and end
render/
  scenes/reel.js         the whole reel; every time in it is a word cue. One picture from the first frame to the last:
                           path     six machines on a winding line (phone, access point, home router, a block of 12 routers,
                                    load balancer, server); the coral dot travels it, the current machine is white-outlined
                           packet   a card of four rows (L2 frame, L3 IP, L4 TCP, L7 HTTP); only the rows the machine reads
                                    light up, in the periwinkle family by layer
                           changes  NAT swap (192.168.1.20 -> 198.51.100.7), MAC rewrite (AP -> next router) and the TTL
                                    countdown (64 -> 52, one tick per router) are white-highlighted, in Geist Mono
                           note     the card under the packet says what the lit machine does; it also carries the loop inset
                                    (TTL 3, 2, 1, 0, white cross) and the two rule cards (plain router: block /orders, crossed;
                                    L7 load balancer: block /admin, ticked)
                           lock     on the L7 row: closed (hex text) while the access point and routers hold the packet,
                                    open for the phone, the L7 load balancer and the server
                           end card "The full lesson ...": wordmark, tech.katta.cc, "Networking layers", link in bio
  engine.js, kit.js      frame engine (tracks, captions with word highlight, audit, lint) and drawing helpers; the engine's globe is kept switched off
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme of the guide's section 3, Instrument Sans, Geist Mono
  vendor/                d3-geo and topojson, only loaded because the engine expects them
  prep_data.js           builds render/data.js and timeline.json (words, caption chunks, frame count)
  render.js              --png t1,t2 sample frames | --cover | --audit | --lint | --video [--jobs 3]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: network-layers-reel.mp4, cover.png, contact-sheet.png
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
