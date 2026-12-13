# Instagram post: "Did you just charge twice?" reel (Idempotency)

The reel `out/idempotency-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the Idempotency lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Your app retried a payment. Did you just charge twice?

One random key per tap on Pay, sent again on every retry. The server claims the key first with a unique insert, charges once and saves the result next to it. A repeat just gets the saved result.

Full lesson: link in bio

#idempotency #systemdesign #payments #softwareengineering #backend
```

## Settings
- **Cover:** `out/cover.png`. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A phone with a Pay $32.00 button on the left, a payment server with a card on the right, and under them a
  keys table with the columns key, status and result. A coral request reaches the server and the card is charged $32.
  The white reply is cut by a snapped line and a white cross in a tunnel, so the app retries and a ghost second charge
  reads $64. The picture rewinds. The phone creates a random key, 7f3a9c, and both the first request and the retry carry
  it. The server inserts the key into the table, which has a unique constraint on key: the row reads running, then done
  with paid $32. A repeat insert bounces off the unique constraint with a white cross, and the saved result goes back to
  the phone, which shows Done. If the first request is still running, the server answers 409 and the phone shows a clock.
  Two inserts with the same key race to the table: one lands, the other bounces. The row expires in 24 hours. The full
  lesson is at tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Where would you keep the keys, and for how long? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the Idempotency lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
