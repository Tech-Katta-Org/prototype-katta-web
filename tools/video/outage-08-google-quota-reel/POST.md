# Instagram post: "Google's login ran out of space" reel (Biggest outages ever, 8/10)

State: posted

The reel `out/outage-08-google-quota-reel.mp4` (1080x1920, 31.9 s) and its cover `out/cover.png` (frame 0). Also works on YouTube Shorts and LinkedIn.
The voice is the real ElevenLabs voice (Ava). Part 8 of the 10-part "Biggest outages ever" series; the facts come only from Google's own incident
report of 14 Dec 2020 (Google Cloud Service Health incident 20013 and the Google Workspace status dashboard's matching report).

## Before posting (once)
- **Series:** post after part 7 (`../outage-07-fastly-reel`); the end card teases part 9 (15 hours of AWS chaos, Oct 2025), so part 9 should follow.
- The reel shows generic art and plain-text app names (Gmail, YouTube, Docs); it draws no logo and does not mock Google or its engineers.

Hook: "Google's login ran out of space."

## Caption
```
Biggest outages ever · Part 8/10
In December 2020 Gmail, YouTube and Docs failed together. A leftover tool from a migration reported the login system's usage as zero, so its storage quota shrank and the database stopped accepting writes.
Follow for part 9: 15 hours of AWS chaos.

#systemdesign #google #softwareengineering #sre #techexplained
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the series tag "BIGGEST OUTAGES EVER · 8/10", the hook "Google's login ran out of space" ("Google's login" in coral)
  and three app cards (Gmail, YouTube, Docs) showing "Couldn't sign in", wired by coral lines to one LOGIN node whose storage gauge is full.
- **Alt text:** "A tag says Biggest outages ever, part 8 of 10. The text reads Google's login ran out of space above three app cards, Gmail, YouTube and Docs, each
  saying Couldn't sign in and wired to one coral LOGIN node with a full storage gauge. A calendar shows 14 December 2020, 03:46 PT. The three apps hang off one login
  service over a database whose quota gauge climbs to its limit line: quota full. A new quota system sits beside an old tool left behind, which reports usage as a big
  zero while the real usage bar is high. The quota limit line slides down below the real usage and the database refuses writes. A counter runs to 45 minutes while a dot
  world map turns coral: failed sign-ins worldwide. The lesson: a usage chart drops straight to zero, an alarm lands, and two guards light up: alert on sudden zero, fail
  safe: keep old quota. The end card says Biggest outages ever, Part 8/10, Next: 15 hours of AWS chaos (Oct 2025), Follow for part 9, tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Sign-ins fail worldwide and nothing shipped today. Where do you look first? A) Storage quota B) Auth service logs C) Network D) A recent migration. Comment a letter 👇 Source: Google incident report (Dec 2020)`

## After posting
- Instagram Insights after 7 days: views, saves, shares, profile visits, follows (in the owners' notes, not the repos).
