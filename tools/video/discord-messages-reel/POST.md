# Instagram post: "One query, not thousands" reel

The reel `out/discord-messages-reel.mp4` (1080×1920) and its cover `out/cover.png`. Ready to post on Instagram once
the real voice is in (the draft uses a stand-in voice); the same files work on YouTube Shorts and LinkedIn.

## Before posting (once)

- **Link in bio:** `https://tech.katta.cc/learn/real-systems/discord-messages`. This is the free case study the reel
  teaches, readable signed out. The reel says "tech.katta.cc" and shows "link in bio".

## Caption

```
Thousands of people read the same message. Your database should answer once. 🔥

What happened at Discord:
1️⃣ One @everyone ping sends thousands of people to the same channel at once
2️⃣ They all read the same partition, and the nodes holding it fall behind
3️⃣ Discord put Rust data services in front of the database
4️⃣ Every request for one channel goes to the same instance (routed by channel ID)

The fix: the first request queries the database. The rest wait, and share its answer. Thousands of reads, one query.

In a system design interview, coalesce identical reads, and route by key so the duplicates meet.

📖 Free case study: Discord's message store, from Cassandra to ScyllaDB. Link in bio → tech.katta.cc

#systemdesign #systemdesigninterview #softwareengineering #backend #databases #distributedsystems #scalability #discord #softwareengineer #codinginterview #techinterview #programming #computerscience #developer
```

## Settings

- **Cover:** `out/cover.png` (the hook). The grid crop (centre 1080×1350) shows the whole hook.
- **Alt text:** "Animated explainer: an @everyone ping sends thousands of readers to one Discord channel, and the
  database partition holding it runs hot. A data service in front sends every request for that channel to the same
  instance; the first request queries the database and the rest share its answer. Learn it free at tech.katta.cc."
- **Audio:** the voice-over only. No music was added (no licence); trending audio can be added in the Instagram
  editor at a low level under the voice if wanted.
- **Share to Facebook / Threads:** optional.
- **Best first comment** (pin it): `Have you seen a hot key take down a database? Full case study (free): link in bio`

## After posting

- Watch tech.katta.cc in Cloudflare Web Analytics the next 48 h: visits to
  `/learn/real-systems/discord-messages` and referrers from `instagram.com` / `l.instagram.com`.
- Note views, saves, shares and profile visits from Instagram Insights after 7 days, to compare with the other reels
  (no numbers in the repos: keep them in the owners' notes).
