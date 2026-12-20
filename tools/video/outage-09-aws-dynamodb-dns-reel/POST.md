# Instagram post: "One empty DNS record broke AWS for 15 hours" reel (Biggest outages ever, 9/10)

State: posted

The reel `out/outage-09-aws-dynamodb-dns-reel.mp4` (1080x1920, 35.5 s) and its cover `out/cover.png` (frame 0). Also works on YouTube Shorts and LinkedIn.
The voice is the real ElevenLabs voice (Ava). Part 9 of the 10-part "Biggest outages ever" series; the facts come only from AWS's own post-event summary of the
us-east-1 DynamoDB disruption (aws.amazon.com/message/101925).

## Before posting (once)
- **Series:** post after part 8 (`../outage-08-google-quota-reel`); the end card teases the finale (Cloudflare, Nov 2025, the config file that doubled), so part 10 should follow.
- The reel shows generic art and plain-text names (AWS, DynamoDB, EC2, Chat, Pay, Video, Shop, Maps, Bank); it draws no logo and does not mock AWS or its engineers.
  The IP addresses on screen are from a documentation range (203.0.113.x), not real ones.

Hook: "One empty DNS record broke AWS for 15 hours."

## Caption
```
Biggest outages ever · Part 9/10
In October 2025, two copies of AWS's own DNS automation raced each other. The cleanup deleted the plan in use, DynamoDB's address in us-east-1 went empty, and EC2 and everything built on it stumbled for about 15 hours.
Follow for the finale.

#systemdesign #aws #softwareengineering #devops #techexplained
```

## Settings
- **Cover:** `out/cover.png` is frame 0: the series tag "BIGGEST OUTAGES EVER · 9/10", the hook "1 empty record broke AWS" ("1 empty record" in coral), a DNS lookup card
  (dynamodb.us-east-1 pointing at an empty coral slot with a blinking cursor) over six app cards (Chat, Pay, Video, Shop, Maps, Bank) that all show an error.
- **Alt text:** "A tag says Biggest outages ever, part 9 of 10. The text reads 1 empty record broke AWS above a DNS lookup card, dynamodb.us-east-1, pointing at an empty coral
  slot, over six app cards that all show an error. A counter runs to 15 hours. A calendar shows 20 October 2025, US-EAST-1. A DNS directory row for dynamodb.us-east-1 loses its
  two addresses and reads EMPTY, tagged US-EAST-1, biggest region. Two automation boxes, Enactor A and Enactor B, race down two lanes: the late one writes an old plan over the new
  plan, then a cleanup broom deletes the live plan. An app's request hits a question mark in front of the DynamoDB database: no address, no database. A stack of DynamoDB, EC2, load
  balancers, Lambda and your app wobbles and turns coral from the bottom up. The lesson: a lock between the two automation boxes (one writer at a time) and a shield on the plan
  (never delete the live plan). The end card says Biggest outages ever, Part 9/10, Finale: Cloudflare, Nov 2025, the config file that doubled, Follow for the finale, tech.katta.cc."
- **Audio:** the voice-over only (no licensed music).
- **First comment** (pin it): `You're on call. DynamoDB's address has no IPs. Where do you look first? A) The DNS record B) DNS automation logs C) Load balancers D) Recent deploys. Comment a letter 👇 Source: AWS summary (Oct 2025)`

## After posting
- Instagram Insights after 7 days: views, saves, shares, profile visits, follows (in the owners' notes, not the repos).
