# Instagram post: "1 tap, 64 requests" reel (Timeouts and retries)

The reel `out/retries-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the Timeouts and retries lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Timeouts and retries: 1 tap. 64 requests.
Three layers, each retrying three times: 4 x 4 x 4 calls hit a server that is already drowning. Retry at one layer, back off with jitter, never retry a bad request.
How many layers retry in your stack?
Send this to the person on call this week.
System design in 30 seconds. Full lesson: link in bio

#retries #systemdesign #backend #softwareengineering #distributedsystems
```

## Settings
- **Cover:** `out/cover.png` (the hook frame: the phone, the counter at 64 and "1 tap. 64 requests."). Check the grid crop (centre 1080x1350):
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A phone with a Track order button, a finger tap and a coral counter racing from 1 to 64 under the huge text 1 tap, 64 requests.
  Sofia's phone calls the API, the API calls orders and orders calls restaurants. Restaurants slows down, every layer times out and
  retries three times, so 4 requests become 16 and then 64, flooding the restaurants box until it cracks. The fix: retry at one layer
  only (64 drops to 4), back off 1, 2, 4 seconds with random jitter that scatters the retries, and never retry a 400 bad request.
  Save this before your next outage."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which layer of your stack should own the retries? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the Timeouts and retries lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
