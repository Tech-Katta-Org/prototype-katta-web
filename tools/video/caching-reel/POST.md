# Instagram post: "Your cache took down your database" reel (Caching)

The reel `out/caching-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the caching lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Caching: your cache just took down your database.
When a hot copy expires, 5,000 requests miss at once. Let one request rebuild it while the rest wait, and delete the cached copy on a price change, don't overwrite it.
Have you ever seen a cache stampede in production? Tell us below.
Send this to the teammate who owns your Redis.
System design in 30 seconds. Full lesson: link in bio

#caching #redis #systemdesign #backend #softwareengineering
```
(An imagined Uber Eats example; the numbers are our own estimates, not Uber's.)

## Settings
- **Cover:** `out/cover.png` (the cracked, flooded database with a white cross and "Your cache did this."). Check the grid crop (centre 1080x1350):
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A database cylinder cracks under a flood of coral request dots, with the huge text Your cache did this. At 7 PM, 10,000
  phones open the same Joe's Pizza menu; Redis answers each in 1 ms while the database sleeps. The cached copy's timer runs out
  and it shatters; 5,000 requests fall through the empty Redis box, the database floods, cracks and gets a white cross. The fix:
  one request rebuilds the copy while the others wait in a grey queue, then all get it at once. One rebuild, not 5,000. When a
  price changes from $14 to $16, delete the cached copy instead of overwriting it. Save this before your next launch."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which of your cached keys would hurt most if it expired at peak traffic? Full lesson: link in bio`
