# Instagram post: "One line of code took Cloudflare down" reel (Biggest outages ever, 6/10)

State: posted

The reel `out/outage-06-cloudflare-regex-reel.mp4` (1080x1920, 33.0 s) and its cover `out/cover.png` (frame 0). Also works on YouTube Shorts and LinkedIn.
The voice is the real ElevenLabs voice (Ava). Part 6 of the 10-part "Biggest outages ever" series; the facts come only from Cloudflare's own
postmortem of the 2 July 2019 outage ("Details of the Cloudflare outage on July 2, 2019", 12 Jul 2019).

## Before posting (once)
- **Series:** post after part 5 (`../outage-05-gitlab-reel`); the end card teases part 7 (one setting broke Reddit, Amazon and gov.uk), so part 7 should follow.
- The reel shows the regex fragment the postmortem prints and generic art; it draws no logo and does not mock Cloudflare or its engineers.

Hook: "One line of code took Cloudflare down."

## Caption
```
Biggest outages ever · Part 6/10
One regex in a firewall rule backtracked until every Cloudflare server hit 100% CPU. 27 minutes of errors, worldwide.
Follow for part 7: one customer setting that broke the web.

#systemdesign #regex #softwareengineering #cloudflare #techexplained
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the series tag "BIGGEST OUTAGES EVER · 6/10", the hook "1 line took Cloudflare down" ("1 line" in coral)
  and a code card with one highlighted coral line, the regex, over a globe whose server dots are turning coral.
- **Alt text:** "A tag says Biggest outages ever, part 6 of 10. The text reads 1 line took Cloudflare down above a globe of server dots turning coral and a
  code card with one highlighted line, the regular expression dot star, open bracket, question mark, colon, dot star equals dot star, close bracket.
  A calendar shows 2 July 2019, 13:42 UTC. A firewall rules card takes in a new rule pushed by an engineer. The regular expression runs along a
  sample input and keeps jumping back while a step counter climbs to over a million. Six server gauges swing to 100 percent CPU. A browser window
  shows 502 Bad Gateway and a stopwatch counts to 27 minutes. One new rule sends a line to every server at the same moment and all turn coral.
  The lesson: the regex gets a worst-case input test and a check, and a staged rollout lights one server, then a few, then all of them.
  The end card says Biggest outages ever, Part 6/10, Next: one setting broke Reddit, Amazon and gov.uk, Follow for part 7, tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `You're on call. Every server worldwide hits 100% CPU minutes after a release. Where do you look first? A) The newest firewall rule B) Traffic graphs C) A DDoS D) Hardware. Comment a letter 👇 Source: Cloudflare (Jul 2019)`

## After posting
- Instagram Insights after 7 days: views, saves, shares, profile visits, follows (in the owners' notes, not the repos).
