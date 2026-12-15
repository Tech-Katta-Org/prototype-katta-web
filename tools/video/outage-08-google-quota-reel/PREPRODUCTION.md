# PREPRODUCTION: "Google's login ran out of quota" (Biggest outages ever · 8/10)

Written by the main session (Opus), 2026-12-15. Row o8 of the queue's "Biggest outages ever series". Script auto-approved by the owner (`../OUTAGES-SCRIPTS.md`). Build it like the other outage reels (shared `outage.js`, series tag, end card), follow every rule in `../REEL-BRIEF.md`, and scaffold from `../outage-07-fastly-reel/` (its layout is the accepted one: art large and centred in the y 520–1357 band, kinetic words on one line at y 475, caption pill at y 1380).

## Sources (primary only)

Google Cloud Service Health, incident 20013, "Google Cloud Infrastructure Components incident" (14 Dec 2020), and the Google Workspace status dashboard's matching incident report:
| Fact | Source (close) |
|---|---|
| When | 14 Dec 2020, 03:46–04:33 US/Pacific (about 47 minutes; the script says "about 45") |
| Impact | Google services needing sign-in (Gmail, YouTube, Google Docs and others) returned errors for authenticated users worldwide |
| Root cause | The User ID Service (Google's identity/login service) ran out of quota in its storage (a Paxos-backed database) |
| Why | During a migration of the quota system (October 2020), parts of the old quota system were left in place and reported the User ID Service's usage as 0 |
| Chain | After a grace period the automated quota system reduced the service's quota; the database could no longer accept writes; reads went stale and authentication lookups failed |
| Fixes | Quota enforcement override, review of the quota system to fail safe when usage reports drop suddenly |

No real logos: "Gmail", "YouTube", "Google Docs" as plain text on generic app cards. "Google" plain text.

## Narration (real voice in `audio/`, used exactly)

> Gmail, YouTube and Google Docs failed together. December 2020. The cause? Google's login system ran out of storage quota. A migration left an old tool reporting its usage as zero. So the quota shrank, and the login database stopped accepting writes. About 45 minutes of failed sign-ins worldwide. The lesson? Never trust a number that suddenly drops to zero. That's part 8 of the biggest outages ever. Follow for part 9.

## Scenes (each cued from a word in `audio/reel.words.json`)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Series tag "BIGGEST OUTAGES EVER · 8/10". Hook "**Google's login** ran out of space" ("Google's login" coral). Hero ≥600 px: three app cards (Gmail, YouTube, Google Docs) each showing "Couldn't sign in" in coral, wired down to one big LOGIN node with a storage gauge pinned at FULL (coral). Motion from frame 0. |
| 1 | "Gmail, YouTube and Google Docs failed together." | The three cards hit on their names; all flip to the error state together on "together"; kinetic "TOGETHER". |
| 2 | "December 2020." | Date card "14 DEC 2020 · 03:46 PT" (shared date component). |
| 3 | "The cause? Google's login system ran out of storage quota." | All three cards wire to one LOGIN service box; under it a database cylinder with a quota bar filling to the limit line, coral "QUOTA FULL" on "quota". |
| 4 | "A migration left an old tool reporting its usage as zero." | Two boxes "NEW QUOTA SYSTEM" and "OLD TOOL (left behind)"; the old tool sends a big readout "USAGE: 0" (coral 0, mono, ≥120 px) on "zero", while the real usage bar beside it is clearly high. |
| 5 | "So the quota shrank, and the login database stopped accepting writes." | The quota limit line slides down below the real usage on "shrank"; the database gets a "WRITES ✗" stamp (coral) on "writes"; incoming write arrows bounce off. |
| 6 | "About 45 minutes of failed sign-ins worldwide." | Timer 0 → 45 min landing on "minutes"; a world dot map (or row of sign-in cards) turning coral; kinetic "WORLDWIDE". |
| 7 | "The lesson? Never trust a number that suddenly drops to zero." | Kinetic "THE LESSON". A usage line chart: steady high line that suddenly drops to 0; on "drops to zero" an alarm marker and a lilac chip "ALERT ON SUDDEN ZERO" / "FAIL SAFE: KEEP OLD QUOTA". |
| 8 | "That's part 8 … Follow for part 9." | End card per series rules; teaser "Next: 15 hours of AWS chaos (Oct 2025)"; small copy of the frame-0 hero. |

## POST.md

Hook: "Google's login ran out of space."

Caption:
> Biggest outages ever · Part 8/10
> In December 2020 Gmail, YouTube and Docs failed together. A leftover tool from a migration reported the login system's usage as zero, so its storage quota shrank and the database stopped accepting writes.
> Follow for part 9: 15 hours of AWS chaos.
>
> #systemdesign #google #softwareengineering #sre #techexplained

First comment: "Source: Google's own incident report (14 Dec 2020). Do you alert when a metric suddenly drops to zero? 👇"
