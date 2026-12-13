# Instagram post: "Retries can kill a slow server" reel (Timeouts and retries)

The reel `out/retries-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the Timeouts and retries lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Retries can turn a slow server into a dead one.

Imagine 20,000 requests a second, a restaurant service that slows down, and every app retrying twice right away: 60,000. It falls over. Wait 1 s, 2 s, 4 s, add a random jitter, and give up after three retries.
Our own estimates, not Uber's.

Full lesson: link in bio

#systemdesign #backend #softwareengineering #reliability #distributedsystems
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "Small phones above a server box labelled Uber Eats restaurant service, with a load gauge and a counter at 20,000
  requests per second. The gauge turns coral and a clock reads timeout. Every phone sends two more requests at once, the
  counter climbs to 60,000, and the cable snaps with a white cross over the server. A timeline then shows waits of 1 s,
  2 s and 4 s with the retries scattered inside each gap, and a tag: max 3 retries. The server recovers in white and the
  counter settles back to 20,000. The text says: give it room, not more work. The full lesson is at tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `What is the longest you would let an app wait before its last retry? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the Timeouts and retries lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
