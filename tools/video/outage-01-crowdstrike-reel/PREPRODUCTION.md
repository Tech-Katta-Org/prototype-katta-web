# PREPRODUCTION: "One file crashed 8.5 million Windows computers" (Biggest outages ever · 1/10)

Written by the main session (Opus), 2026-12-15. First reel of the **Biggest outages ever** series (queue table "Biggest outages ever series", row o1). Script approved by the owner. Follow `../REEL-BRIEF.md` (lessons a–d), the v4 growth rules in `../REEL-FACTORY.md` and the lessons of `../news-2026-12-15-azure-dns-reel`:
- the cover is frame 0;
- kinetic words leave in 4 frames or fewer;
- counters finish on their spoken word;
- the caption is hidden during the end card;
- labels are at least 48 px and the hero is at least 600 px;
- at least 24 px clearance above the caption pill;
- nothing sits in the right 150 px or the bottom 350 px;
- a visible change every 1–2 s.

Scaffold from `../news-2026-12-15-azure-dns-reel` (no globe needed; drop d3-geo if unused).

## Series rules (every outage reel)

- A **series tag** stays on screen for the whole reel, top-left under the safe zone: "BIGGEST OUTAGES EVER · 1/10" (lilac text on a dark pill). It replaces the topic chip.
- The last spoken line is "That's part 1 of the biggest outages ever. Follow for part 2." On it, the end card shows: the series title large, "Part 1/10", a "Next: Facebook vanished for 6 hours" teaser line, a Follow prompt, the wordmark and tech.katta.cc. The last frame loops back to frame 0's pose.

## Sources (primary only)

| Fact | Source |
|---|---|
| 21 input fields defined, the sensor passed only 20; reading the 21st was an out-of-bounds read that crashed Windows; staged deployment is a committed fix | CrowdStrike Channel File 291 Root Cause Analysis, 6 Aug 2024 |
| Bad file out 04:09 UTC 19 Jul 2024, reverted 05:27 UTC (78 min); crashed hosts needed Safe Mode / recovery and deleting `C-00000291*.sys` by hand | CrowdStrike "Technical Details: Falcon Content Update for Windows Hosts" |
| About 8.5 million Windows devices, under 1% of Windows machines | Microsoft blog (D. Weston), 20 Jul 2024 |
| Airlines grounded: Delta about 7,000 cancellations over 5 days | Delta CEO / SEC filing coverage (caption only) |

Rules: claim nothing beyond the table. No mocking CrowdStrike. Don't show real Windows logos; a generic blue "crash" screen with a sad-face-free plain message ("Your device ran into a problem") is fine as a generic look, but no Microsoft logo.

## Narration (the real voice is in `audio/`, 34.08 s, used exactly)

> One file crashed 8.5 million Windows computers. July 19, 2024. CrowdStrike pushed a tiny update to its security software. The update asked for 21 inputs. The software only passed 20. Reading that missing twenty-first crashed Windows at boot. CrowdStrike pulled the update 78 minutes later. But every crashed machine had to be fixed by hand. The lesson? Roll out to a few machines first. That's part 1 of the biggest outages ever. Follow for part 2.

## Scenes (every beat cued from a word in `audio/reel.words.json`)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Series tag. Huge hook "8.5 MILLION blue screens" with "8.5 MILLION" in coral. Below: one laptop (≥600 px) with a blue crash screen, small motion from frame 0. |
| 1 | "One file crashed 8.5 million Windows computers." | A single file icon `C-00000291.sys` drops in; a grid of laptops flips blue one after another, wave-like; a counter runs to 8.5M and lands on "million". |
| 2 | "July 19, 2024." | Date stamp card "19 JUL 2024 · 04:09 UTC". |
| 3 | "CrowdStrike pushed a tiny update to its security software." | A small update packet flies from a cloud labelled "CrowdStrike" into many laptops (fan-out lines). "tiny" pops as kinetic word. |
| 4 | "The update asked for 21 inputs." | A row of 21 slots; the counter "21" lands on "21". |
| 5 | "The software only passed 20." | 20 slots fill lilac one by one fast; slot 21 stays empty, outlined coral. "20" lands on "20". |
| 6 | "Reading that missing twenty-first crashed Windows at boot." | A red arrow reaches into slot 21 → screen shake → the laptop goes blue, then reboots, blue again (boot loop, two cycles). Kinetic "OUT OF BOUNDS". |
| 7 | "CrowdStrike pulled the update 78 minutes later." | Timeline bar 04:09 → 05:27 UTC with a "78 MIN" counter landing on "minutes". The packet is pulled back (reverse arrow). |
| 8 | "But every crashed machine had to be fixed by hand." | One person icon walks along a row of blue laptops turning each back to normal one at a time (slow, deliberate), with label "Safe Mode → delete 1 file". |
| 9 | "The lesson? Roll out to a few machines first." | Kinetic "THE LESSON". Staged rollout: 1 machine → 100 → everyone, three lilac rings growing, a check on the first ring before the next lights. Label "STAGED ROLLOUT". |
| 10 | "That's part 1 … Follow for part 2." | End card (series rules above). Caption hidden. |

## Colours

Coral is failure (crash screens, the empty slot, the bad file); lilac `#E8D2FF` and periwinkle are healthy and the fix; the crash blue is a muted `#1F5FBF`, used only for crashed screens; background is the site's dark theme.

## POST.md

Hook: "One file. 8.5 million blue screens."

Caption:
> Biggest outages ever · Part 1/10
> One tiny update crashed 8.5 million Windows PCs and grounded airlines. The bug? It asked for 21 inputs and got 20.
> Follow for part 2: how Facebook vanished for 6 hours.
>
> #systemdesign #softwareengineering #crowdstrike #techexplained #coding

First comment: "Sources: CrowdStrike root cause analysis (Aug 2024), Microsoft (Jul 2024). Which outage should be part 10? 👇"
