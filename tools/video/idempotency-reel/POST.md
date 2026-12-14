# Instagram post: "Charged twice for one order" reel (Idempotency)

The reel `out/idempotency-reel.mp4` (1080x1920) and its cover `out/cover.png`. Also works on YouTube Shorts and LinkedIn.
The voice is a stand-in until the real voice exists (`README.md`).

## Before posting (once)
- **Link in bio:** the Idempotency lesson on tech.katta.cc (check the route when the site is live).

## Caption
```
Idempotency: you paid once. Your bank says twice.
One unique key per tap, the same key on every retry, and the server returns the first receipt instead of charging again.
Where else would a double request hurt in your app?
Send this to whoever builds your checkout.
System design in 30 seconds. Full lesson: link in bio

#idempotency #systemdesign #payments #backend #softwareengineering
```

## Settings
- **Cover:** `out/cover.png` (the hook frame: the buzzing phone with two charges and "Charged twice.").
- **Alt text:** "A phone buzzing with two bank notifications, Uber Eats minus $32.00 twice, and the huge text Charged twice. Sofia taps
  Pay in a subway tunnel, the payment goes through but the reply is lost, so the app retries and the total jumps from $32 to $64.
  The fix: every tap gets a unique key, 7f3a, and the retry sends the same key. The server stamps SEEN, does not charge again and
  sends back the first receipt. Keys sit in a UNIQUE slot, so of two simultaneous retries only one wins. One tap, one key, one
  charge. Save this before you build checkout."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Where do you store idempotency keys, and for how long? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the Idempotency lesson, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
