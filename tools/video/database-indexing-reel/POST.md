# Instagram post: "Your index is there" reel

The reel `out/database-indexing-reel.mp4` (1080×1920) and its cover `out/cover.png`. Also works on YouTube Shorts and
LinkedIn. The draft has a stand-in voice; post only the version with the real voice.

## Before posting (once)

- **Link in bio:** `https://tech.katta.cc/learn/concepts/database-indexing`. This is a **paid** article: the reel
  promises the full lesson, not a free one. The reel says "tech.katta.cc", "THE FULL LESSON" and "link in bio".

## Caption

```
Your index is there. The database isn't using it. 🔍

Priya opens My orders.
1️⃣ Uber Eats indexed customer id, then created at
2️⃣ Her latest 20 orders sit together: one jump and 20 steps
3️⃣ Ask for every order since 7 pm and the index can't find them: they are spread through every customer's block

The database reads the whole table: 400 million rows, about 15 seconds.

The fix: put the equality columns first, and the sort or range column last.

In a system design interview, say which queries your index can't serve.

📖 Full lesson: Database indexing. Link in bio → tech.katta.cc

#systemdesign #systemdesigninterview #softwareengineering #backend #database #databaseindexing #sql #postgresql #btree #performance #softwareengineer #codinginterview #techinterview #programming #computerscience
```

## Settings

- **Cover:** `out/cover.png` (the hook). Check the grid crop (centre 1080×1350) shows the whole hook.
- **Alt text:** "Animated explainer: a food-delivery app's orders table has an index on customer id and created at. A
  customer's latest 20 orders are one jump and 20 steps, but every order since 7 pm is spread through every
  customer's block, so the database reads all 400 million rows. The fix is to put the equality columns first and the
  sort or range column last. The full lesson is at tech.katta.cc."
- **Audio:** the voice-over only. No music was added (no licence); trending audio can be added in the Instagram editor
  at a low level under the voice if wanted.
- **First comment** (pin it): `Which query would your index miss? Full lesson: link in bio`

## After posting

- Cloudflare Web Analytics, next 48 h: visits to `/learn/concepts/database-indexing`, referrers `instagram.com` /
  `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
