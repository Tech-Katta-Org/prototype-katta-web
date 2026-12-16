# Instagram post: "287 IndiGo flights cancelled. The cause was Azure." reel (News, recovery)

State: ready-for-review

The reel `out/news-2026-12-16-azure-indigo-reel.mp4` (1080x1920, 36.9 s) and its cover `out/cover.png` (frame 0). Also works on
YouTube Shorts and LinkedIn. The voice is the real ElevenLabs voice (Ava). It is a news reel; the facts come from the Azure
status history entry (tracking ID YG6T-SK8), a preliminary statement, and the IndiGo figures (Business Standard, citing the
airline and the civil aviation ministry).

## Before posting (once)
- Check the Azure status history once more: if the post-incident review (PIR, due within 72 hours of mitigation) has been
  published and changes a fact (times, cause, the exact change), fix the caption first. The reel goes no further than the
  preliminary statement ("the Host Agent was unexpectedly terminating or failing to start").
- The reel is not part of the outages series: no part number, no "Next" teaser.

## Caption
```
287 IndiGo flights cancelled. 51,000+ passengers hit. The cause was a Microsoft Azure storage outage.

Microsoft says the Host Agent, software that runs the servers behind Azure Storage, kept crashing from Sunday 22:50 IST. VMs and databases on top went down with it.
Engineers had a working fix by 01:41 IST. But recovery tooling and permission problems slowed the rollout, so for about three and a half hours servers were fixed by hand.

The lesson: test your recovery tools before you need them.

Microsoft is still investigating the exact change. The full review is due soon.
Sources: Azure status history (tracking ID YG6T-SK8); Business Standard (IndiGo figures).

#systemdesign #azure #indigo #devops #techexplained
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the NEWS · RECOVERY chip, "287 flights" (coral) "cancelled", "The cause: Azure", a
  departures board with three CANCELLED rows over a cloud rack labelled AZURE STORAGE with a coral warning, and the source tag
  "Source: Azure status YG6T-SK8 · 14 Dec 2026". Check the grid crop (centre 1080x1350) shows the whole hook:
  `ffmpeg -v error -y -i out/cover.png -vf "crop=1080:1350:0:285" out/cover-grid.png`.
- **Alt text:** "A lilac NEWS · RECOVERY label above the text 287 flights cancelled, with 287 flights in coral, and The cause: Azure.
  Below it a dark departures board with three rows marked CANCELLED in coral, over a cloud-shaped server rack labelled AZURE
  STORAGE with a coral warning triangle. A source tag reads Azure status YG6T-SK8, 14 Dec 2026. The board flips row by row to
  CANCELLED and a counter lands on 287 flights cancelled. A crowd of passenger icons turns coral under a 51,000+ counter. A box
  for IndiGo's check-in and booking systems hangs by cables from a Microsoft Azure cloud, which turns coral as the cables snap.
  A clock reads 22:50 IST Sunday over four servers whose Host Agent chips crash and restart in a loop. A stack of storage,
  virtual machines, databases and apps goes dark from the bottom up. A clock reads 01:41 IST over a fix card: clear agent
  state, restart agent, reset server health. A button, run on all servers, is stamped permission denied, and one hand fixes a
  grid of servers one at a time while a clock runs from 01:41 to 05:16 and a bar stays near 7%. Lesson cards read practise
  recovery and check permissions before the outage; then the button works and the whole grid flips at once. End card:
  Follow for more outages, explained, tech.katta.cc. Source: Azure status history, tracking ID YG6T-SK8."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `You're on call at 1 am. The fix works on one server. What do you do next? A) Script it for all servers B) Fix them by hand C) Pause all deploys D) Call for more hands. Comment a letter 👇`

## After posting
- Cloudflare Web Analytics, next 48 h: referrers `instagram.com` / `l.instagram.com`.
- Instagram Insights after 7 days: views, saves, shares, profile visits (in the owners' notes, not the repos).
- When Microsoft publishes the post-incident review, check it against the caption and consider a follow-up if it changes the story.
