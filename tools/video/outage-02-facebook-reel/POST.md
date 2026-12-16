# Instagram post: "Facebook vanished for 6 hours" reel (Biggest outages ever, 2/10)

State: posted

The reel `out/outage-02-facebook-reel.mp4` (1080x1920, 43.6 s) and its cover `out/cover.png` (frame 0). Also works on
YouTube Shorts and LinkedIn. The voice is the real ElevenLabs voice (Ava). Part 2 of the 10-part "Biggest outages ever" series; the
facts come only from Meta Engineering, "More details about the Oct. 4 Facebook outage" (5 Oct 2021).

## Before posting (once)
- **Series:** post after part 1 (`../outage-01-crowdstrike-reel`); the end card teases part 3 (the AWS S3 typo, 2017), so part 3 should follow.
- **Link in bio:** suggested: the "Multi-region and recovery" lesson on tech.katta.cc (syllabus 08.04 `multi-region-and-recovery`; the owner decides, and the route must exist when the site is live).
- The reel does not say anything about badges or doors that did not work (press reports, not Meta).

Hook: "Facebook vanished for 6 hours."

## Caption
```
Biggest outages ever · Part 2/10
One routine command took Facebook, Instagram and WhatsApp off the internet for 6 hours. Even their own tools couldn't find them.
Follow for part 3: the typo that broke half the internet.

#systemdesign #softwareengineering #networking #techexplained #coding
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the series tag "BIGGEST OUTAGES EVER · 2/10", the hook "Facebook vanished for 6 hours" (vanished in
  coral) and three flickering generic app tiles labelled Facebook, Instagram and WhatsApp. Check the grid crop (centre 1080x1350) shows the
  whole hook: `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A tag says Biggest outages ever, part 2 of 10. The text reads Facebook vanished for 6 hours, with vanished in coral, above three
  flickering app tiles labelled Facebook, Instagram and WhatsApp. A counter runs from 0 to 6 hours and the tiles grey out and dissolve. A
  calendar shows 4 October 2021. A terminal types a routine command to check backbone capacity. A globe shows data centers joined by
  links, and every link is cut one after another. An audit tool shield stands in the command's path, cracks, and the command passes.
  Three DNS servers lose their lines to the data centers and switch themselves off. A phone book entry for facebook.com has no address, and a
  laptop shows three rows that say can't connect. A person goes into a data center through secure access, a lock opens slowly, and the network
  links light up again. The lesson: keep a way in that doesn't run through the broken thing, shown as a lit out-of-band access path beside a
  broken main path. The end card says Biggest outages ever, Part 2/10, Next: a typo that broke half the internet (AWS S3, 2017), Follow for
  part 3, tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `You're on call. Facebook, WhatsApp and Instagram vanish from DNS. Where do you look first? A) DNS servers B) BGP routes C) Last config change D) Data centre network. Comment a letter 👇 Source: Meta Engineering (Oct 2021)`

## After posting
- Cloudflare Web Analytics, next 48 h: visits to the lesson page, referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits, follows (in the owners' notes, not the repos).
