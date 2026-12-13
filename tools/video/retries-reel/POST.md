# Instagram post: "One tap, sixty-four requests" reel (Timeouts and retries)

The reel `out/retries-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the Timeouts and retries lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
One tap on Uber Eats can become 64 requests.

Three layers, each retrying three times: 4 x 4 x 4 calls hit a server that is already struggling. Retry at one layer, wait longer each time with jitter, and retry only errors a retry can fix.

Full lesson: link in bio

#systemdesign #backend #softwareengineering #reliability #distributedsystems
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A call chain from top to bottom: Sofia's phone, the API, the order service and the restaurant service. The
  restaurant service slows down and each layer times out and retries three times. Four requests leave the phone, each
  splits into four (16), and each of those into four again (64), pouring into the restaurant service until its load
  gauge overflows and a white cross lands on it: 64 calls for one tap. Three rules follow: only the phone retries
  (4 x 1 x 1 = 4), waits grow 1 s, 2 s, 4 s with the clients' retries spread out by jitter, and only timeouts and 503
  are retried, never a 400 bad request. The restaurant service recovers. The full lesson is at tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which layer of your stack should own the retries? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the Timeouts and retries lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
