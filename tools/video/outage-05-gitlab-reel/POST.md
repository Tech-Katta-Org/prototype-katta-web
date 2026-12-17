# Instagram post: "GitLab deleted its own database" reel (Biggest outages ever, 5/10)

State: posted

The reel `out/outage-05-gitlab-reel.mp4` (1080x1920, 33.8 s) and its cover `out/cover.png` (frame 0). Also works on YouTube Shorts and LinkedIn.
The voice is the real ElevenLabs voice (Ava). Part 5 of the 10-part "Biggest outages ever" series; the facts come only from GitLab's own
postmortem of the 31 January 2017 database outage (published 10 Feb 2017) and its live incident doc.

## Before posting (once)
- **Series:** post after part 4 (`../outage-04-knight-capital-reel`); the end card teases part 6 (Cloudflare regex), so part 6 should follow.
- The reel shows a generic `delete data/` command and generic backup types; it names no engineer and does not mock GitLab.

Hook: "GitLab deleted its own database."

## Caption
```
Biggest outages ever · Part 5/10
A late-night delete hit the wrong server. 300 GB gone. Five backup methods, none working reliably. A 6-hour-old copy saved GitLab.
Follow for part 6: the regex that took down Cloudflare.

#systemdesign #database #devops #softwareengineering #techexplained
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the series tag "BIGGEST OUTAGES EVER · 5/10", the hook "GitLab deleted its own database" (deleted in
  coral) and a database cylinder labelled PRODUCTION DB, draining at 62 percent, with data blocks falling into a trash can.
- **Alt text:** "A tag says Biggest outages ever, part 5 of 10. The text reads GitLab deleted its own database above a database cylinder
  labelled production DB that drains from 62 percent to 0 percent while data blocks fall into a trash can. A calendar shows 31 January 2017,
  late at night. Two databases, primary and secondary, are joined by a dashed replication arrow; the secondary is behind. A command card
  reading delete data aims at the secondary, then snaps to the primary. A counter lands at 300 GB and the primary's data blocks vanish.
  Five backup cards each get a cross: working, 0 of 5. A lilac copy card, 6 hours old, refills the cylinder except a gap marked 6 hours lost,
  and a live stream window appears. The lesson: a backup that was restored gets a check, one never restored stays untested and is not a backup.
  The end card says Biggest outages ever, Part 5/10, Next: one regex took down Cloudflare, Follow for part 6, tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `Your production database is gone. You have five backup methods. Which do you trust first? A) Nightly dumps B) Disk snapshots C) The replica D) The staging copy. Comment a letter 👇 Source: GitLab postmortem (Feb 2017)`

## After posting
- Instagram Insights after 7 days: views, saves, shares, profile visits, follows (in the owners' notes, not the repos).
