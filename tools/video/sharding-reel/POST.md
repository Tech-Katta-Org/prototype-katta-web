# Instagram post: "Sharding is easy, the shard key is the hard part" reel (Sharding)

The reel `out/sharding-reel.mp4` (1080x1920, 48.8 s) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the Sharding lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Sharding is easy. The shard key is the hard part.

City gave one shard 12,000 writes a second. Order id spread the writes but scattered a customer's orders over all four shards. Customer id did both jobs.
Our own estimates, not Uber's.

Full lesson: link in bio

#systemdesign #sharding #databases #softwareengineering #backend
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "Four database shards with a load bar each and a dashed limit line at 10,000 writes a second. Sharding by city,
  New York's shard takes 12,000 writes, crosses the line and fails, shown by a snapped line and a white cross. Sharding
  by a hash of the order id, every shard gets 7,500, but when Sofia opens her past orders the app asks all four shards
  and waits for the slowest. Sharding by a hash of the customer id, writes stay even and all of Sofia's orders sit on one
  shard, so one query asks one shard. A scorecard keeps the three results, and the closing rule is: pick a key that spreads
  writes evenly and that your busiest query already has. The full lesson is at tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which shard key would you pick for orders, and why? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the Sharding lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
