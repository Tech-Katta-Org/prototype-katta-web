# Instagram post: "Add one node, 80% of keys move" reel

The reel `out/consistent-hashing-reel.mp4` (1080×1920) and its cover `out/cover.png`. Also works on YouTube Shorts and
LinkedIn. The draft has a stand-in voice; post only the version with the real voice.

## Before posting (once)

- **Link in bio:** `https://tech.katta.cc/learn/concepts/consistent-hashing`. This is a **paid** article: the reel
  promises the full lesson, not a free one. The reel says "tech.katta.cc", "THE FULL LESSON" and "link in bio".

## Caption

```
Add one cache node, and 80% of your keys move. 🔀

5 pm. Uber Eats' cache is four Redis nodes and 40 million keys. A promo at 6 pm needs a fifth.
1️⃣ With hash % N, going from 4 to 5 nodes moves 80% of the keys: 32 million
2️⃣ That is 40,000 misses a second, against a database that takes 20,000

On a hash ring, only the arc the new node takes moves: about a fifth, 8 million keys, 10,000 misses a second. The database can take that.

Before any resize, ask: how many keys move, and can the database take their misses?

(Our own estimates, not Uber's.)

📖 Full lesson: Consistent hashing. Link in bio → tech.katta.cc

#systemdesign #systemdesigninterview #softwareengineering #backend #consistenthashing #redis #caching #distributedsystems #scalability #database #softwareengineer #codinginterview #techinterview #programming #computerscience
```

## Settings

- **Cover:** `out/cover.png` (the hook). Check the grid crop (centre 1080×1350) shows the whole hook.
- **Alt text:** "Animated explainer: a food-delivery app's cache has four Redis nodes and 40 million keys. Adding a fifth node
  with hash mod N moves 80% of the keys, 32 million, which is 40,000 misses a second against a database that takes
  20,000. On a hash ring only the new node's arc moves, about a fifth: 8 million keys and 10,000 misses a second.
  Numbers are our own estimates. The full lesson is at tech.katta.cc."
- **Audio:** the voice-over only. No music was added (no licence); trending audio can be added in the Instagram editor
  at a low level under the voice if wanted.
- **First comment** (pin it): `Do you know how many keys move when your cache grows? Full lesson: link in bio`

## After posting

- Cloudflare Web Analytics, next 48 h: visits to `/learn/concepts/consistent-hashing`, referrers `instagram.com` /
  `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
