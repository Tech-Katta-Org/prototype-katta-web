# Instagram post: "95 of 100 reads skip the database" reel

The reel `out/caching-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Caption
```
95 of every 100 menu reads never reach the database.

7 PM in New York: 50,000 reads a second, and a database that takes 10,000.
A cache keeps each menu in memory: 1 ms, not 20. The database sees 2,500.
The catch is a stale price, so delete the key when the menu is edited.
Fast reads, fresh prices. Full lesson: link in bio

#systemdesign #caching #backend #softwareengineering #scalability
```
(Our own estimates for an imagined example, not Uber's.)

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "Phones at the top send a stream of coral dots down to a database that shakes while a counter reaches
  50,000 requests a second and the pipe snaps at its 10,000 limit. A cache box appears in the middle: 95 of every 100
  dots stop there in 1 ms, the counter falls to 2,500 and the database goes calm. Then the cache shows a stale $14
  while the database says $16; deleting the key lets the next read fetch $16. The full lesson is at tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `What would you cache first in your own app, and what happens when it goes stale? Full lesson: link in bio`
