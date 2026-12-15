# PREPRODUCTION: "One typo broke thousands of websites" (Biggest outages ever · 3/10)

Written by the main session (Opus), 2026-12-15. Row o3 of the queue's "Biggest outages ever series". Script auto-approved by the owner (`../OUTAGES-SCRIPTS.md`). Build it like `../outage-02-facebook-reel`: same series tag, end card and shared `outage.js`, and every rule in `../REEL-BRIEF.md` (especially 19: use the whole height; labels fit their tiles; lines never cross labels; 21: the end card shows a small copy of the frame-0 hero).

## Sources (primary only)

AWS, "Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region" (aws.amazon.com/message/41926, March 2017):
| Fact | Source wording (close) |
|---|---|
| When | 28 Feb 2017, 9:37 AM PST; S3 fully recovered 1:54 PM PST (about 4 h) |
| Trigger | An authorized S3 team member, following an established playbook, ran a command meant to remove a small number of servers for one of the S3 subsystems used by the billing process; one input was entered incorrectly and a larger set of servers was removed |
| Spread | The removed servers supported two other S3 subsystems (index and placement), which had to be fully restarted; S3 in US-EAST-1 could not serve requests, and other AWS services there that rely on S3 were affected |
| Status page | AWS could not update the service health dashboard because its admin console depended on S3 |
| Fix | The tool was changed to remove capacity more slowly, with safeguards so capacity can't be removed below a subsystem's minimum required level |

"Thousands of websites" is widely reported, not in AWS's summary; the voice says it, so the on-screen art shows generic site tiles, no real brand logos. Never mock AWS or the engineer.

## Narration (real voice in `audio/`, used exactly)

> One typo broke thousands of websites. February 2017. An AWS engineer ran a command to remove a few S3 servers. One input was wrong, and it removed far more. S3 in Virginia went down for about four hours. Even AWS's own status page couldn't update: it depended on S3. The fix? Tools now remove capacity slowly, never below a safe minimum. That's part 3 of the biggest outages ever. Follow for part 4.

## Scenes (each cued from a word in `audio/reel.words.json`)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Series tag "BIGGEST OUTAGES EVER · 3/10". Huge hook "One **typo**. Thousands of sites down." ("typo" coral). Hero ≥600 px: a terminal card with a command line where one argument is highlighted coral, and behind it a grid of small website tiles going grey. Motion from frame 0 (cursor blink, tiles flicker). |
| 1 | "One typo broke thousands of websites." | Website tiles (generic, "site" glyphs) grey out in a wave; a counter "1,000s" lands on "websites". |
| 2 | "February 2017." | Date card "28 FEB 2017". |
| 3 | "An AWS engineer ran a command to remove a few S3 servers." | Terminal types a generic command `remove-capacity --servers <n>` (no real AWS syntax); a rack row of ~12 S3 server blocks, 2 of them highlighted lilac as "a few". |
| 4 | "One input was wrong, and it removed far more." | The `<n>` argument flips coral (wrong value); on "far more" most of the rack blocks drop out (coral X), not just 2. Kinetic "FAR MORE". |
| 5 | "S3 in Virginia went down for about four hours." | Map pin "US-EAST-1 · N. Virginia"; a clock counter 0 → 4 h landing on "hours". |
| 6 | "Even AWS's own status page couldn't update: it depended on S3." | A generic status-page card with all green-looking (use white ✓, per palette) rows frozen, a chain line from the card to the S3 bucket icon, which is coral/down. Label "status page → depends on S3". Kinetic "DEPENDED ON S3". |
| 7 | "The fix? Tools now remove capacity slowly, never below a safe minimum." | Kinetic "THE FIX". The rack again: blocks leave one at a time slowly; a lilac horizontal "SAFE MINIMUM" line stops removal; a block that tries to go below bounces back. |
| 8 | "That's part 3 … Follow for part 4." | End card per series rules; teaser "Next: $460 million lost in 45 minutes (Knight Capital)"; small copy of the frame-0 terminal. |

## POST.md

Hook: "One typo. Thousands of sites down."

Caption:
> Biggest outages ever · Part 3/10
> One mistyped input removed far more S3 servers than intended, and AWS's own status page couldn't say so: it ran on S3.
> Follow for part 4: $460 million lost in 45 minutes.
>
> #systemdesign #aws #softwareengineering #techexplained #coding

First comment: "Source: AWS, 'Summary of the Amazon S3 Service Disruption' (March 2017). What does your status page depend on? 👇"
