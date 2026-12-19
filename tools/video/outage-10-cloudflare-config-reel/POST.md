# Instagram post: "One permission change took down a big part of the web" reel (Biggest outages ever, 10/10, finale)

State: ready-for-review

The reel `out/outage-10-cloudflare-config-reel.mp4` (1080x1920, 32.3 s) and its cover `out/cover.png` (frame 0). Also works on YouTube Shorts and LinkedIn.
The voice is the real ElevenLabs voice (Ava). Part 10 of the 10-part "Biggest outages ever" series (the finale); the facts come only from Cloudflare's own postmortem
("Cloudflare outage on November 18, 2025").

## Before posting (once)
- **Series:** post after part 9 (`../outage-09-aws-dynamodb-dns-reel`). This is the last part: the end card says COMPLETE and asks which outage to cover next.
- The reel shows generic art and plain-text names (Cloudflare, ClickHouse, Proxy); it draws no logo and does not mock Cloudflare or its engineers.

Hook: "One permission change took down a big part of the web."

## Caption
```
Biggest outages ever · Part 10/10 (finale)
In November 2025 a database permission change made a query return every row twice. A config file doubled past a hard limit, Cloudflare's proxy crashed, and because the file was rebuilt every five minutes, the network kept flickering up and down for hours.
The lesson: validate config like code.

That's the series. Which outage should we break down next? Tell us in the comments.

#systemdesign #cloudflare #softwareengineering #sre #techexplained
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the series tag "BIGGEST OUTAGES EVER · 10/10 · FINALE", the hook "1 permission change broke the web" ("1 permission change" in coral), a flat cloud labelled
  CLOUDFLARE with a coral warning, wired to six browser cards that all show "5xx error".
- **Alt text:** "A tag says Biggest outages ever, part 10 of 10, finale. The text reads 1 permission change broke the web above a cloud labelled Cloudflare with a warning sign, wired to six browser
  cards that all show a 5xx error. A calendar shows 18 November 2025, started 11:20 UTC. A database labelled ClickHouse sits over a permission card: a padlock opens and the query now also sees
  the underlying tables. A query result of five rows gets a second copy of every row, ten rows in all. A feature file doubles in size, its bar passes the line marked limit 200, and a proxy
  box shakes, turns coral and shows a cross and the word crashed. A five minute clock rebuilds the file, good then bad, and a network bar flips between up and down. The lesson: a gate called
  validate, with size, duplicates and limits, lets a good config file through and stops a bad one with a cross; config equals code. The end card says Biggest outages ever, 10 of 10, complete,
  shows a strip of ten small icons, one per part, and asks which one next, comment, tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment:** none (no automated comments, owner rule of 2026-12-17; `publish_instagram.sh` ignores a first-comment line). Source: Cloudflare's own postmortem (18 Nov 2025).

## After posting
- Instagram Insights after 7 days: views, saves, shares, profile visits, follows (in the owners' notes, not the repos).
