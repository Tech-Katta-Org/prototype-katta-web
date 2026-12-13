# Instagram post: "Seven layers, one tap" reel (OSI model)

The reel `out/osi-model-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the OSI model lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Every tap on your phone goes down seven layers.

HTTP writes the request. TLS encrypts it. TCP adds the port and resends what is lost. IP adds the server's address and keeps it the whole trip. Wi-Fi adds the next hop's MAC address, rewritten at every router. Then it leaves as radio waves.
That is why an L4 load balancer sees only addresses and ports, and an L7 one can route by URL.

Full lesson: link in bio

#osimodel #networking #systemdesign #softwareengineering #backend
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A stack of seven numbered layer rows, 7 Application down to 1 Physical, lights up one by one while a
  packet is built beside it. HTTP adds GET /menu. TLS wraps it with a lock and the text turns to hex. TCP adds port
  443 and numbered pieces; piece 2 is lost in coral and re-sent in white. IP adds the address 203.0.113.10, pinned as
  unchanged. Wi-Fi adds a MAC address that changes at a router hop. The packet then leaves Sofia's phone as radio
  waves. Two cards compare an L4 load balancer, which sees only 203.0.113.10 : 443 behind a lock, with an L7 one that
  decrypts and routes GET /menu to a menu service. The full lesson is at tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which layer do you debug at most, and what tool do you reach for? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the OSI model lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
