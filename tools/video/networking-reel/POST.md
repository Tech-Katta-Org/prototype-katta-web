# Instagram post: "Four round trips" reel

The reel `out/networking-reel.mp4` (1080×1920) and its cover `out/cover.png`. Ready to post on Instagram; the same
files work on YouTube Shorts and LinkedIn.

## Before posting (once)

- **Link in bio:** `https://tech.katta.cc/learn/concepts/networking-essentials`. This is the free article the reel
  teaches, readable signed out. The reel says "tech.katta.cc" and shows "link in bio".
- **Bio line** (suggestion): `System design interview prep · learn it, then practise it on a live canvas ·
  tech.katta.cc`

## Caption

```
Your app is slow before your server even starts. 🐢

Before the first request arrives, the phone pays for 4 round trips:
1️⃣ DNS – find the server
2️⃣ TCP – open a connection
3️⃣ TLS – agree on encryption keys
4️⃣ the request itself

On 4G that's ~240 ms, a quarter of a second, before your code runs.

The fix: keep the connection open (and use HTTP/2), so every next request costs 1 round trip.

In a system design interview, count round trips first.

📖 Free lesson: Networking for system design. Link in bio → tech.katta.cc

#systemdesign #systemdesigninterview #softwareengineering #backend #networking #http #tcp #softwareengineer #codinginterview #techinterview #programming #webdevelopment #computerscience #developer
```

## Settings

- **Cover:** `out/cover.png` (the hook). Check the grid crop (centre 1080×1350) shows the whole hook.
- **Alt text:** "Animated explainer: a phone in New York makes four round trips to a server in Virginia (DNS, TCP,
  TLS, then the request), about 240 ms on 4G; keeping the connection open makes each next request one round trip.
  Learn it free at tech.katta.cc."
- **Audio:** the voice-over only. No music was added (no licence); trending audio can be added in the Instagram
  editor at a low level under the voice if wanted.
- **Share to Facebook / Threads:** optional.
- **Best first comment** (pin it): `Which one surprised you: DNS, TCP or TLS? Full lesson (free): link in bio`

## After posting

- Watch tech.katta.cc in Cloudflare Web Analytics the next 48 h: visits to
  `/learn/concepts/networking-essentials` and referrers from `instagram.com` / `l.instagram.com`.
- Note views, saves, shares and profile visits from Instagram Insights after 7 days, to compare with the next reel
  (no numbers in the repos: keep them in the owners' notes).
