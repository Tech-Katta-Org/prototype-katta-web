# Instagram post: "Google answered in 7 ms. Physics says it can't." reel (How a request travels), v3

The reel `out/request-travels-reel.mp4` (1080x1920) and its cover `out/cover.png` (frame 0). Also works on YouTube Shorts
and LinkedIn. The voice is the real ElevenLabs voice (Ava).

## Before posting (once)
- **Link in bio:** `https://tech.katta.cc/learn/concept/request-travels` (readable by anyone; check the route when the
  site is live).

## Caption
```
How a request travels: Google answered in 7 ms. Physics says it can't.

Sofia, in Sydney, opens Google. Google has a data center in Singapore, 6,300 km away.
Light in a fibre cable needs at least 63 ms there and back.
So who replied in 7 ms (our own test)? A front door: an edge server Google keeps right in Sydney.

The fix:
→ answer from a server near the user
→ the fastest trip is the short one

Where's the nearest edge server to you? Guess before you check.
Send this to the friend who thinks every request goes to the other side of the world.
Save it for your next system design interview.

System design in 30 seconds · Part 7
Full lesson: link in bio
(7 ms is our own test. 63 ms is a floor for light in glass, not a measurement.)

#systemdesign #networking #cdn #softwareengineer #backenddevelopment
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the HOW A REQUEST TRAVELS chip, "Google answered in 7 ms." and a stopwatch frozen
  at 7 ms. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A lilac HOW A REQUEST TRAVELS label above the text Google answered in 7 ms, over a stopwatch frozen at 7 ms on a
  globe, marked our own test. The word IMPOSSIBLE? shakes in. The globe turns to Sydney, where Sofia taps the Google search
  bar on her phone. A dashed line runs 6,300 km to Google's data center in Singapore. A coral light pulse runs out and a white
  one back while a counter climbs to 63 ms, at least, the speed of light in glass. Two bars on one scale show 63 ms against a
  tiny 7 ms, with a big question mark: who replied? The long line snaps with a white cross and a lilac door opens beside
  Sydney: an edge server. The short trip repeats, 7 ms. The globe pulls back and lilac door dots light up around the world.
  Save this before your next system design interview. tech.katta.cc, How a request travels."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Where do you think the nearest front door to you is? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to `/learn/concept/request-travels`, referrers `instagram.com` /
  `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
