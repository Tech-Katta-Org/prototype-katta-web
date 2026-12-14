# Instagram post: "Your tap, 7 layers deep" reel (OSI model)

The reel `out/osi-model-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the OSI model lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Your tap goes 7 layers deep before it leaves your phone.

HTTP writes GET /menu. TLS locks it. TCP chops it into numbered pieces for port 443. IP writes the server's address. Wi-Fi addresses the next hop. Then it leaves as radio waves.
That is why an L4 load balancer only sees ports, while an L7 one can read the URL.

Full lesson: link in bio

#osimodel #networking #systemdesign #softwareengineering #backend
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A finger taps a phone and seven glowing layer slabs burst out of it. Then one big slab per layer: 7 HTTP writes GET /menu; 6 and 5 TLS slams a padlock on it and the text turns to hex; 4 TCP chops it into pieces 1, 2, 3 and port :443; 3 IP stamps the address 203.0.113.10; 2 Wi-Fi stamps the next hop's MAC 3c:22:fb:01; 1 it leaves as radio waves that fill the screen. A split screen shows an L4 load balancer, grey and locked, seeing only :443, and an L7 one whose lock opens to read GET /menu. Save this for your next system design."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which layer do you debug at most, and what tool do you reach for? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the OSI model lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
