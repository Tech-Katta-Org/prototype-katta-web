# Instagram post: "One typo broke thousands of websites" reel (Biggest outages ever, 3/10)

State: posted

The reel `out/outage-03-aws-s3-reel.mp4` (1080x1920, 33.1 s) and its cover `out/cover.png` (frame 0). Also works on YouTube Shorts and
LinkedIn. The voice is the real ElevenLabs voice (Ava). Part 3 of the 10-part "Biggest outages ever" series; the facts come only from
AWS, "Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region" (March 2017). "Thousands of websites" is
widely reported, not in AWS's summary.

## Before posting (once)
- **Series:** post after part 2 (`../outage-02-facebook-reel`); the end card teases part 4 (Knight Capital), so part 4 should follow.
- The reel shows generic site tiles and a generic bucket labelled "S3" (no logos); the command is generic, not real AWS syntax.

Hook: "One typo. Thousands of sites down."

## Caption
```
Biggest outages ever · Part 3/10
One mistyped input removed far more S3 servers than intended, and AWS's own status page couldn't say so: it ran on S3.
Follow for part 4: $460 million lost in 45 minutes.

#systemdesign #aws #softwareengineering #techexplained #coding
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the series tag "BIGGEST OUTAGES EVER · 3/10", the hook "One typo. Thousands of sites down." (typo in
  coral), twelve generic site tiles (some already down) and a terminal with the command `remove-capacity --servers <n>` whose argument is coral.
- **Alt text:** "A tag says Biggest outages ever, part 3 of 10. The text reads One typo. Thousands of sites down, with typo in coral, above a grid of
  website tiles that go grey one by one and a terminal that becomes a counter reading 1,000s. A calendar shows 28 February 2017. A terminal
  types a command to remove capacity beside a rack of twelve server blocks labelled S3 servers, and two are highlighted. The input is wrong,
  it turns coral, and nine of the twelve blocks drop out. A map pin marks US-EAST-1, N. Virginia, turns coral, and a clock counts to four
  hours. A status page card with white checkmarks cannot update, because a line leads from it to an S3 bucket that is down. The fix: the
  blocks leave one at a time, a safe minimum line holds, and a block that tries to cross it bounces back. The end card says Biggest outages ever,
  Part 3/10, Next: $460 million lost in 45 minutes (Knight Capital), Follow for part 4, tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `You're on call. S3 errors spike, but your status page still says green. Where do you look first? A) The last command anyone ran B) Error logs C) Capacity graphs D) The status page itself. Comment a letter 👇 Source: AWS (Mar 2017)`

## After posting
- Instagram Insights after 7 days: views, saves, shares, profile visits, follows (in the owners' notes, not the repos).
