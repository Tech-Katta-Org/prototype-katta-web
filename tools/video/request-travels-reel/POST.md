# Instagram post: "Which computer answers when you open Google?" reel

The reel `out/request-travels-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and
LinkedIn. The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** `https://tech.katta.cc/learn/concept/request-travels` (readable by anyone; check the route when the
  site is live).

## Caption
```
Which computer answers when you open Google? 🌏

Sofia is in Sydney. Google has a data center in Singapore.
Light in a cable needs 63 ms there and back, at best.
In our own test, Google said hello in 7 ms.

63 ms against 7 ms: nothing an ocean away can answer that fast.

The answer: a front door. Google keeps them near its users, all over the world, and the first computer you reach is one of them.

📖 Full lesson: What happens when you type www.google.com? Link in bio → tech.katta.cc

#systemdesign #softwareengineering #backend #networking #latency #internet #cdn #google #webdevelopment #distributedsystems #computerscience #learnprogramming #techeducation #sysdesign
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A globe turns to Sydney. A coral dot crawls along a dashed line to Singapore and a white one comes back, while a
  counter reaches 63 ms. A much smaller bar shows 7 ms, what our own test measured. The long line snaps with a cross.
  A lilac door opens beside Sydney, then lilac dots light up across the globe. The full lesson is at tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Where do you think the nearest front door to you is? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to `/learn/concept/request-travels`, referrers `instagram.com` /
  `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
