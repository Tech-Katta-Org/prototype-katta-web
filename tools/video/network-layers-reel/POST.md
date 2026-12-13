# Instagram post: "Four envelopes" (Networking layers) reel

The reel `out/network-layers-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and
LinkedIn. The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the networking-layers lesson on tech.katta.cc (set the exact route when the lesson page is live).

## Caption
```
Your order leaves your phone inside four envelopes. 📦

HTTP writes it. TCP numbers the pieces. IP writes the address. Wi-Fi carries it to the router.
When an order fails, check from the bottom: network, address, port, then HTTP's reply.

Full lesson: link in bio

#networking #softwareengineering #backend #systemdesign #debugging
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "An order card, #4821, for $24.90, is wrapped one by one in four boxes: HTTP, TCP with three numbered
  pieces, IP addressed to 203.0.113.10, and Wi-Fi to her router. A line from the phone to the server snaps with a white
  cross and the boxes go grey. Then the boxes light from the outside in, each with a tick: network, address, port,
  HTTP reply. The line 'Name the layer.' ends the reel; the full lesson is at tech.katta.cc. The order and the
  numbers are made up for the example."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which layer do you check first when an order fails? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the lesson page, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
