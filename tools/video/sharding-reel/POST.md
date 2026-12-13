# Instagram post: "Four shards, one still melts" reel (Sharding)

The reel `out/sharding-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the Sharding lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Split a database four ways, and one shard can still melt.

Imagine 30,000 order writes a second and a database that handles 10,000. Four shards sounds like the fix. Split by city and New York takes 40%: 12,000 writes. Split by a hash of the order id and every shard gets 7,500.
Our own estimates, not Uber's.

Full lesson: link in bio

#systemdesign #sharding #databases #softwareengineering #backend
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "One periwinkle database with a load bar and a dashed limit line at 10,000 writes a second. A counter rises to 30,000
  and the bar overshoots the line in coral. The database splits into four shards. Split by city, New York's bar
  passes the line at 12,000 while the others stay under it; it is crossed out with a white cross. Split by a hash of
  the order id, all four bars sit even at 7,500 under the line. The text asks: where do the writes land? The full
  lesson is at tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Which shard key would you pick for orders, and why? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the Sharding lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
