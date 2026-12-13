# Instagram post: "Your cache can knock your database over" reel

The reel `out/caching-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the caching lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Your cache can knock your database over.

Cache-aside: ask Redis first, on a miss read the database and save a copy. Trap 1: on a write, update the database, then delete the cached copy, don't overwrite it. Trap 2: when a hot key expires, thousands of requests rebuild it at once. Let one rebuild while the rest wait.
Full lesson: link in bio

#caching #redis #systemdesign #backend #softwareengineering
```
(An imagined Uber Eats example; the numbers are our own estimates, not Uber's.)

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "Sofia's phone asks an app server for a menu. The server checks Redis first: a hit returns the menu in 1 ms;
  a miss reads the database in 20 ms and saves a copy in Redis for 10 minutes. When the restaurant raises the price from
  $14 to $16, Redis still shows the stale $14 in coral until the key is deleted after the database update. A card shows
  two racing writes leaving the old price $15 in the cache, crossed out. At 7:00 PM the copy expires and 5,000 requests
  miss at once; the database load bar turns coral and overflows. In the fix, one request rebuilds the copy with a lock
  while the others wait, then all get the answer. The full lesson is at tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which of your cached keys would hurt most if it expired at peak traffic? Full lesson: link in bio`
