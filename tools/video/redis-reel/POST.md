# Instagram post: "When Redis is full" reel

The reel `out/redis-reel.mp4` (1080×1920) and its cover `out/cover.png`. The same files work on YouTube Shorts and
LinkedIn. **Draft:** the voice is a stand-in until the real voice-over replaces it; don't post this version.

## Before posting (once)

- **Link in bio:** `https://tech.katta.cc/learn/components/redis`. This is the free article the reel teaches,
  readable signed out. The reel says "tech.katta.cc" and shows "link in bio".

## Caption

```
Your Redis cache fills up, and new writes start failing. 🧱

That's the default policy, noeviction:
• nothing is removed
• new writes get an OOM error
• reads still work

Right for data that must not vanish. Wrong for a cache.

The fix for a cache: maxmemory + allkeys-lru.
Redis samples a few keys and removes the one read longest ago, so the write goes through.

In a system design interview, say what happens at the limit.

📖 Free lesson: Redis. Link in bio → tech.katta.cc

#systemdesign #systemdesigninterview #redis #caching #backend #softwareengineering #softwareengineer #database #codinginterview #techinterview #programming #computerscience #developer
```

## Settings

- **Cover:** `out/cover.png` (the hook). Check the grid crop (centre 1080×1350) shows the whole hook.
- **Alt text:** "Animated explainer: a Redis cache of restaurant menus fills to its memory limit. With the default
  policy, noeviction, a new write is refused with an out-of-memory error while reads still work. With allkeys-lru,
  Redis samples a few keys, removes the one read longest ago, and the write goes through. Learn it free at
  tech.katta.cc."
- **Audio:** the voice-over only. No music was added (no licence); trending audio can be added in the Instagram
  editor at a low level under the voice if wanted.
- **Best first comment** (pin it): `What does your cache do when it's full? Full lesson (free): link in bio`

## After posting

- Watch visits to `/learn/components/redis` and referrers from `instagram.com` / `l.instagram.com` for 48 h.
- Note views, saves, shares and profile visits after 7 days in the owners' notes (no numbers in the repos).
