# Instagram post: "Tap Pay once, charged twice?" reel (Idempotency)

The reel `out/idempotency-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the Idempotency lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Tap Pay once, get charged twice?

Sofia taps Pay in the subway. The reply is lost in a tunnel, so her app tries again. Without a guard, that is a second $32 charge. Send a unique key with the payment and the server returns the saved result: one key, one charge.
Our own estimates, not Uber's.

Full lesson: link in bio

#systemdesign #idempotency #payments #softwareengineering #backend
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A phone with a Pay $32.00 button on the left, a payment server on the right and two dashed lanes between them.
  A coral request travels to the server and a counter reads charged $32. The white reply is cut by a snapped line and a
  white cross in a tunnel. A second coral request sends the counter to $64 in coral. The counter rewinds to $32. The
  request now carries a tag, key 7f3a, and the server saves '7f3a -> paid $32' in a small table. The same key comes
  again, the server finds the row and sends the saved white reply, and the counter stays at $32. The text says: one key,
  one charge. The full lesson is at tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Where would you store the keys, and for how long? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the Idempotency lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
