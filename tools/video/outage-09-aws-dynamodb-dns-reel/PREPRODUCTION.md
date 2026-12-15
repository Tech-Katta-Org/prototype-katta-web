# PREPRODUCTION: "One empty DNS record broke AWS for 15 hours" (Biggest outages ever · 9/10)

Written by the main session (Opus), 2026-12-15. Row o9 of the queue's "Biggest outages ever series". Script auto-approved by the owner (`../OUTAGES-SCRIPTS.md`). Build it like the other outage reels (shared `outage.js`, series tag, end card), follow every rule in `../REEL-BRIEF.md`, and scaffold from `../outage-08-google-quota-reel/` (accepted layout: art large and centred in the y 520–1357 band, kinetic words on one line at y 475, caption pill at y 1380).

## Sources (primary only)

AWS, "Summary of the Amazon DynamoDB Service Disruption in the Northern Virginia (US-EAST-1) Region" (aws.amazon.com/message/101925):
| Fact | Source (close) |
|---|---|
| When | Began 19 Oct 2025, 11:48 PM PDT; DynamoDB DNS restored about 2:25 AM PDT 20 Oct; all AWS services recovered by about 3:01 PM PDT 20 Oct (about 15 hours end to end) |
| Root cause | A latent race condition in DynamoDB's automated DNS management system left the regional endpoint `dynamodb.us-east-1.amazonaws.com` with an empty DNS record |
| Mechanism | Two independent DNS Enactors (copies of the automation applying DNS plans). One, delayed, applied an old plan over the newer one; the other's cleanup then deleted that old plan, which removed all IP addresses for the endpoint |
| Effect | Nothing could resolve DynamoDB's address, so new connections to DynamoDB in us-east-1 failed |
| Knock-on | EC2's instance-launch system (which depends on DynamoDB) fell behind and launches failed for hours; Network Load Balancer health checks and many services built on EC2 (Lambda, ECS and others) were impaired |
| Fixes | AWS disabled the DNS automation worldwide and committed to fixing the race and adding protections against applying incorrect plans |

"us-east-1" is AWS's largest region (say "biggest region", don't add numbers). No real logos: plain text "AWS", "DynamoDB", "EC2".

## Narration (real voice in `audio/`, used exactly)

> For about 15 hours, apps across the internet kept breaking. October 2025. The root? One DNS record for DynamoDB, in AWS's biggest region, turned up empty. Two copies of an automation raced each other, and the cleanup deleted the live plan. No address, no database. Then EC2 and the services built on it stumbled for hours. The lesson? Guard your automation against itself. That's part 9 of the biggest outages ever. Follow for the finale.

## Scenes (each cued from a word in `audio/reel.words.json`)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Series tag "BIGGEST OUTAGES EVER · 9/10". Hook "**1 empty record** broke AWS" ("1 empty record" coral). Hero ≥600 px: a DNS lookup card `dynamodb.us-east-1 → ` followed by an empty coral-outlined slot (blinking cursor), with a grid of app cards below all showing errors. Motion from frame 0. |
| 1 | "For about 15 hours, apps across the internet kept breaking." | Grid of 6–9 generic app cards flickering into error; a big "15 HOURS" counter landing on "hours". |
| 2 | "October 2025." | Shared date card "20 OCT 2025 · US-EAST-1". |
| 3 | "The root? One DNS record for DynamoDB, in AWS's biggest region, turned up empty." | A phone-book style DNS table; the row `dynamodb.us-east-1.amazonaws.com` with IP addresses; on "empty" the IPs vanish and the cell goes coral "EMPTY". Small region tag "US-EAST-1 · BIGGEST REGION". |
| 4 | "Two copies of an automation raced each other, and the cleanup deleted the live plan." | Two robot/gear boxes "ENACTOR A" and "ENACTOR B" racing along two lanes (kinetic "RACE"); A writes "OLD PLAN" over "NEW PLAN"; then B's broom "CLEANUP" deletes the plan in use on "deleted"; the plan card shatters coral. |
| 5 | "No address, no database." | Big two-line kinetic statement: "NO ADDRESS" → "NO DATABASE": an app's arrow to the DynamoDB cylinder hits a "?" and bounces. |
| 6 | "Then EC2 and the services built on it stumbled for hours." | A dependency stack: DynamoDB at the bottom, EC2 above, then "LOAD BALANCERS", "LAMBDA", "YOUR APP" on top; blocks wobble and go coral bottom-up on "stumbled". |
| 7 | "The lesson? Guard your automation against itself." | Kinetic "THE LESSON". The two enactors again, now with a lilac lock between them "ONE WRITER AT A TIME" and a shield on the plan "NEVER DELETE THE LIVE PLAN". |
| 8 | "That's part 9 … Follow for the finale." | End card per series rules; teaser "Finale: the config file that doubled (Cloudflare, Nov 2025)"; small copy of the frame-0 hero. |

## POST.md

Hook: "One empty DNS record broke AWS for 15 hours."

Caption:
> Biggest outages ever · Part 9/10
> In October 2025, two copies of AWS's own DNS automation raced each other. The cleanup deleted the plan in use, DynamoDB's address in us-east-1 went empty, and EC2 and everything built on it stumbled for about 15 hours.
> Follow for the finale.
>
> #systemdesign #aws #softwareengineering #devops #techexplained

First comment: "Source: AWS's own post-event summary of the us-east-1 disruption (Oct 2025). Were you on call that night? 👇"
