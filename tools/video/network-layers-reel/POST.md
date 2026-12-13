# Instagram post: "Which layers does each machine read?" reel (Networking layers)

The reel `out/network-layers-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and
LinkedIn. The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the networking layers lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Your request crosses a dozen machines, and each one reads only the layers it needs.

The Wi-Fi access point reads L2, the MAC address. Your home router reads L3 and swaps your private IP for a public one. Every router after it lowers the TTL, so a packet in a loop dies.
That is why a plain router can't block a URL, but an L7 load balancer can.

Full lesson: link in bio

#networking #osimodel #systemdesign #softwareengineering #backend
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A path of six machines (phone, Wi-Fi access point, home router, a block of twelve routers, load balancer,
  server) beside a packet card with four rows: L2 frame, L3 IP, L4 TCP, L7 HTTP. A coral dot travels the path and each
  machine lights only the rows it reads. The access point reads L2. The home router reads L3 and swaps the source address
  192.168.1.20 for 198.51.100.7. The L2 row is rewritten for the next router. Twelve routers read only L3 while a TTL
  field counts down from 64 to 52; a small loop of two routers shows TTL reaching 0 and a white cross. A load balancer
  reads the port at L4, or opens the lock on the L7 row to read POST /orders. The server reads all four rows. A plain
  router, with the L7 row locked, cannot block /orders (white cross); an L7 load balancer can block /admin (white tick).
  The full lesson is at tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which layer do you reach for first when a request goes missing? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the networking layers lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
