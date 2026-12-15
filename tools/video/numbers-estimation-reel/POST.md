# Instagram post: "Your servers handled the average. Then dinner happened." reel (Numbers and estimation), v3

The reel `out/numbers-estimation-reel.mp4` (1080x1920, 34.8 s) and its cover `out/cover.png` (frame 0). Also works on YouTube
Shorts and LinkedIn. The voice is the real ElevenLabs voice (Ava).

## Before posting (once)
- **Link in bio:** the "Numbers and estimation" lesson on tech.katta.cc (syllabus 01.02 `numbers-estimation`; check the route
  when the site is live).

## Caption
```
Capacity estimation: your servers handled the average. Then dinner happened.

A big city does 1,000,000 orders a day. Divide by 86,400 seconds: about 12 a second. Easy.
But 30% of orders land between 7 and 9 PM. That's over 40 a second, and about double on a Friday.
Each order is about 10 requests, so the real peak is over 800 requests a second, not 120.

The fix:
→ estimate the peak, not the average
→ size for the peak

Which number would you have forgotten to multiply: the dinner share, the Friday, or the 10 requests per order?
Send this to the teammate who sizes servers by the daily average.
Save it for your next system design interview.

System design in 30 seconds · Part 8
Full lesson: link in bio
(An imagined Uber Eats city; the numbers are our own estimates.)

#systemdesign #capacityplanning #scalability #backenddevelopment #softwareengineer
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the CAPACITY ESTIMATION chip, "Your servers handled the average." and a calm server rack
  with a coral wave of request dots about to hit it. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A lilac CAPACITY ESTIMATION label above the text Your servers handled the average, over a calm server rack with a
  wave of coral request dots about to hit it. Then dinner happens: the wave hits, the rack flashes coral and shakes, and a 503
  error pops up. Over a city skyline a counter climbs to 1,000,000 orders a day, marked our own estimates. Dividing by 86,400
  seconds gives about 12 orders a second, drawn as a flat line on a 24 hour chart. A coral spike grows between 7 and 9 PM: 30%
  of orders, over 40 a second, and it doubles to over 80 on a Friday. One order splits into 10 requests (menu, cart, pay,
  track). Two bars on one scale show the real peak, over 800 requests a second, against an average plan of 120, about 7 times
  too small. The rack is rebuilt tall enough to meet the peak line and the wave bounces off. Save this before your next system
  design interview. tech.katta.cc, Numbers and estimation."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `What is the busiest hour for your own service, and how many times the daily average is it? Full lesson: link in bio`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the lesson page, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
