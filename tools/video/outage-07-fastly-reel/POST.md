# Instagram post: "One setting broke Reddit, Amazon and gov.uk" reel (Biggest outages ever, 7/10)

State: posted

The reel `out/outage-07-fastly-reel.mp4` (1080x1920, 35.4 s) and its cover `out/cover.png` (frame 0). Also works on YouTube Shorts and LinkedIn.
The voice is the real ElevenLabs voice (Ava). Part 7 of the 10-part "Biggest outages ever" series; the facts come only from Fastly's own
summary of the 8 June 2021 outage ("Summary of June 8 outage", 8 Jun 2021). The sites named are reported, not in Fastly's post.

## Before posting (once)
- **Series:** post after part 6 (`../outage-06-cloudflare-regex-reel`); the end card teases part 8 (Google's login ran out of quota), so part 8 should follow.
- The reel shows generic art and plain-text site names; it draws no logo and does not mock Fastly or its engineers.

Hook: "One setting broke Reddit, Amazon and gov.uk."

## Caption
```
Biggest outages ever · Part 7/10
A bug hid in Fastly's CDN for a month. Then one customer pushed a perfectly valid setting, and 85% of the network returned errors. Reddit, Amazon and gov.uk were among the sites reported down.
Follow for part 8: the day Google's login ran out of quota.

#systemdesign #cdn #softwareengineering #devops #techexplained
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the series tag "BIGGEST OUTAGES EVER · 7/10", the hook "1 setting broke the web" ("1 setting" in coral)
  and three browser cards (Reddit, Amazon, GOV.UK) showing 503 errors, wired by coral lines to one glowing node, FASTLY.
- **Alt text:** "A tag says Biggest outages ever, part 7 of 10. The text reads 1 setting broke the web above three browser cards, Reddit, Amazon and GOV.UK, all
  showing a 503 error and wired to one glowing coral node called Fastly. A calendar shows 8 June 2021, 09:47 UTC. The three sites sit behind one CDN band
  called Fastly, with users reaching them only through it. A strip from 12 May to 8 June shows a bug sliding into the CDN's code and sleeping there.
  One customer flips a setting, a white check says valid, and a pulse wakes the bug. A counter climbs to 85 percent while 17 of 20 edge nodes turn coral.
  A timer shows the problem detected in 1 minute and another counts to 49 minutes while the nodes recover to 95 percent healthy. The lesson: the sites
  hang from one node, a single point of failure; a second CDN node beside it takes over, multi-CDN failover.
  The end card says Biggest outages ever, Part 7/10, Next: Google's login ran out of quota, Follow for part 8, tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `85% of your CDN is returning errors and nothing shipped today. Where do you look first? A) Customer config changes B) Last month's deploy C) Traffic spike D) Network routes. Comment a letter 👇 Source: Fastly (Jun 2021)`

## After posting
- Instagram Insights after 7 days: views, saves, shares, profile visits, follows (in the owners' notes, not the repos).
