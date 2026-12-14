# Instagram post: "Your cache took down your database" reel (Caching)

The reel `out/caching-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is the real ElevenLabs voice (Ava).

## Before posting (once)
- **Link in bio:** the caching lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Caching: your cache just took down your database.

7 PM. 10,000 people open the same menu. Redis serves each in 1 ms.
Then the cached copy expires, and 5,000 requests miss at the same instant. Every one hits the database. It falls over.
This is a cache stampede.

The fix:
→ let one request rebuild the copy while the rest wait
→ on a price change, delete the cached copy, don't overwrite it

Ever seen a cache stampede in production?
Send this to the teammate who owns your Redis.
Save it for your next system design interview.

System design in 30 seconds · Part 4
Full lesson: link in bio
(An imagined Uber Eats example; the numbers are our own estimates.)

#caching #redis #systemdesign #backenddevelopment #softwareengineer
```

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
