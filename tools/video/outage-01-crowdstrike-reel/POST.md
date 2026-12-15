# Instagram post: "One file crashed 8.5 million Windows computers" reel (Biggest outages ever, 1/10)

State: posted

The reel `out/outage-01-crowdstrike-reel.mp4` (1080x1920, 35.2 s) and its cover `out/cover.png` (frame 0). Also works on
YouTube Shorts and LinkedIn. The voice is the real ElevenLabs voice (Ava). Part 1 of the 10-part "Biggest outages ever" series; the
facts come only from CrowdStrike's root cause analysis (6 Aug 2024), its technical details of the content update, and Microsoft's blog (20 Jul 2024).

## Before posting (once)
- **Series:** this is part 1; part 2 is "Facebook vanished for 6 hours" (`../outage-02-facebook-reel`). Post them in order.
- **Link in bio:** suggested: the "Safe deployments" lesson on tech.katta.cc (syllabus 09.04 `safe-deployments`; the owner decides, and the route must exist when the site is live).
- The "grounded airlines" in the caption rests on reported cancellations (for example Delta, about 7,000 over five days); the reel itself does not claim it.

Hook: "One file. 8.5 million blue screens."

## Caption
```
Biggest outages ever · Part 1/10
One tiny update crashed 8.5 million Windows PCs and grounded airlines. The bug? It asked for 21 inputs and got 20.
Follow for part 2: how Facebook vanished for 6 hours.

#systemdesign #softwareengineering #crowdstrike #techexplained #coding
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the series tag "BIGGEST OUTAGES EVER · 1/10", the hook "8.5 MILLION blue screens" (8.5 MILLION in
  coral) and one blue-screen laptop with a coral outline. Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png` (the tag's top edge is cut by the crop; the hook is whole).
- **Alt text:** "A tag says Biggest outages ever, part 1 of 10. Above a blue-screen laptop the text reads 8.5 million blue screens, with 8.5 million in
  coral. A file named C-00000291.sys lands and a grid of laptops turns blue one after another while a counter runs to 8.5 million.
  A calendar shows 19 July 2024, 04:09 UTC. A cloud labelled CrowdStrike sends a tiny update to laptops with security software. The update asks
  for 21 inputs, shown as 21 numbered slots; the software passes only 20, and slot 21 is empty. Reading it is out of bounds and a laptop shows a
  blue crash screen, restarts and crashes again. A timeline from 04:09 to 05:27 UTC counts 78 minutes until the update is pulled. One person
  fixes the crashed laptops one by one: Safe Mode, delete 1 file. The lesson: three rings grow from 1 machine to 100 to everyone, a staged
  rollout. The end card says Biggest outages ever, Part 1/10, Next: Facebook vanished for 6 hours, Follow for part 2, tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Sources: CrowdStrike root cause analysis (Aug 2024), Microsoft (Jul 2024). Which outage should be part 10? 👇`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the lesson page, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits, follows (in the owners' notes, not the repos).
