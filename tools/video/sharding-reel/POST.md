# Instagram post: "Three fine, one on fire" reel (Sharding)

The reel `out/sharding-reel.mp4` (1080x1920, 33.6 s) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is the real ElevenLabs voice (Ava).

## Before posting (once)
- **Link in bio:** the Sharding lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Sharding: we split the database into four. One still caught fire.

Shard orders by city, and New York is 40% of all orders: 12,000 writes a second on a shard built for 10,000. Three shards fine, one melting. That's a hot shard.

The fix:
→ shard by a hash of the customer id
→ writes spread evenly, about 7,500 per shard
→ one customer's orders live on one shard, so their order history is one query, not four

Pick the key your busiest query already has.

What would you shard your orders table by?
Send this to someone about to shard their database.

System design in 30 seconds · Part 6
Full lesson: link in bio
(An imagined Uber Eats example; the numbers are our own estimates.)

#sharding #databases #systemdesign #systemdesigninterview #softwareengineer
```

## Settings
- **Cover:** `out/cover.png` (the burning, cracking New York shard beside three fine ones, "3 fine. 1 on fire."). Check the grid crop (centre 1080x1350):
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "Four database shards drawn as tall cylinders. Three are cool, under the limit; one, New York, glows coral, cracks and burns, with the
  text 3 fine. 1 on fire. Sharded by city, New York gets 40% of orders, 12,000 writes a second, and its bar shoots past a dashed 10,000
  limit line until the shard melts, shown by a snapped crack and a white cross. The fix: shard by a hash of the customer id. The four
  bars level out at 7,500 each in white. Sofia's orders fly into one shard. One big white arrow, one query, sits beside four crossed-out
  coral arrows. The rule: shard by what you query. Save this before you shard."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which key would you shard your orders by, and which query would hurt most if it hit every shard? Full lesson: link in bio`
