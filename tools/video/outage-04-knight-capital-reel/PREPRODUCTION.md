# PREPRODUCTION: "$460 million lost in 45 minutes" (Biggest outages ever · 4/10)

Written by the main session (Opus), 2026-12-15. Row o4 of the queue's "Biggest outages ever series". Script auto-approved by the owner; the line "Within days, Knight needed a rescue" in `../OUTAGES-SCRIPTS.md` was replaced by the SEC-backed "It sent about 4 million trades nobody wanted." Build it like the other outage reels (shared `outage.js`, series tag, end card) and follow every rule in `../REEL-BRIEF.md`.

## Sources (primary only)

SEC order instituting proceedings against Knight Capital Americas LLC (Release No. 70694, 16 Oct 2013), and the SEC press release of the same day:
| Fact | Source (close) |
|---|---|
| Loss | Knight lost more than $460 million (SEC) in about 45 minutes after the market opened on 1 Aug 2012 |
| Deploy | New code for its router (for NYSE's Retail Liquidity Program) was deployed to its eight servers; a technician did not copy it to one of the eight, and no one noticed |
| Dead code | That server still held old, unused "Power Peg" code; the new code repurposed a flag that used to activate Power Peg, so orders with the flag set woke the dead code on that server |
| Effect | It sent millions of orders: more than 4 million executions in 154 stocks (over 397 million shares) in about 45 minutes |
| Lesson | SEC faulted the lack of controls, including no written deployment procedures and no second-technician review; automated, verified deploys and removing dead code are the general lessons |

Say "the SEC says" nowhere in the voice (no room); the caption and first comment cite the SEC. Don't mock Knight or the technician. No stock tickers on screen; generic "BUY / SELL" order chips.

## Narration (real voice in `audio/`, 28.56 s, used exactly)

> A trading firm lost 460 million dollars in 45 minutes. August 1, 2012. Knight Capital put new code on eight servers. One server was missed. It still had old, dead code, and a reused flag woke it up. It sent about 4 million trades nobody wanted. The lesson? Automate deploys, and delete dead code. That's part 4 of the biggest outages ever. Follow for part 5.

## Scenes (each cued from a word in `audio/reel.words.json`)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Series tag "BIGGEST OUTAGES EVER · 4/10". Huge hook "**$460 MILLION** in 45 minutes" ("$460 MILLION" coral). Hero ≥600 px: a money counter "-$460,000,000" in coral over a falling line chart. Motion from frame 0 (line ticking down). |
| 1 | "lost 460 million dollars in 45 minutes" | Counter spins down to -$460M landing on "million"; a stopwatch 0 → 45 min landing on "minutes". |
| 2 | "August 1, 2012." | Date card "1 AUG 2012 · 9:30 AM market open". |
| 3 | "Knight Capital put new code on eight servers." | Eight server boxes in a row (2×4 grid if width needs); a "NEW CODE" packet drops into each one in turn, each turns lilac with a ✓. |
| 4 | "One server was missed." | Server 8 stays grey, no ✓; a coral outline pulses on it; kinetic "1 MISSED". |
| 5 | "It still had old, dead code, and a reused flag woke it up." | Zoom into server 8: a dusty code block labelled "OLD, DEAD CODE"; a flag icon labelled "FLAG" flips on, the old code lights coral ("woke it up"). |
| 6 | "It sent about 4 million trades nobody wanted." | Order chips "BUY"/"SELL" pour out of server 8 faster and faster; counter to "4,000,000+" landing on "million". Kinetic "4 MILLION TRADES". |
| 7 | "The lesson? Automate deploys, and delete dead code." | Kinetic "THE LESSON". Two lilac chips pop each on its word: "AUTOMATED DEPLOY ✓ 8/8" (all eight servers tick together) and "DELETE DEAD CODE" (the old block fades out). |
| 8 | "That's part 4 … Follow for part 5." | End card per series rules; teaser "Next: GitLab deleted its own database"; small copy of the frame-0 counter. |

## POST.md

Hook: "$460 million lost in 45 minutes."

Caption:
> Biggest outages ever · Part 4/10
> One of eight servers missed a deploy. Old code woke up and fired 4 million trades in 45 minutes. Knight Capital lost $460 million.
> Follow for part 5: the day GitLab deleted its own database.
>
> #systemdesign #softwareengineering #devops #techexplained #coding

First comment: "Source: SEC order against Knight Capital (Oct 2013). Does your team still have dead code behind a flag? 👇"
