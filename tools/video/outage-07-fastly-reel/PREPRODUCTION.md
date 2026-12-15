# PREPRODUCTION: "One setting broke Reddit, Amazon and gov.uk" (Biggest outages ever · 7/10)

Written by the main session (Opus), 2026-12-15. Row o7 of the queue's "Biggest outages ever series". Script auto-approved by the owner (`../OUTAGES-SCRIPTS.md`). Build it like the other outage reels (shared `outage.js`, series tag, end card) and follow every rule in `../REEL-BRIEF.md`. Scaffold from `../outage-06-cloudflare-regex-reel/`.

## Sources (primary only)

Fastly blog, "Summary of June 8 outage" (Nick Rockwell, 8 Jun 2021):
| Fact | Source (close) |
|---|---|
| When | 8 Jun 2021; disruption began 09:47 UTC |
| Latent bug | A software deployment on 12 May 2021 introduced a bug that a specific customer configuration could trigger under specific circumstances |
| Trigger | A customer pushed a valid configuration change that included those circumstances |
| Effect | 85% of Fastly's network returned errors |
| Detection | Detected within one minute |
| Recovery | 95% of the network operating normally within 49 minutes |

The affected sites (Reddit, Amazon, gov.uk, and others) are widely reported, not in Fastly's post: the caption says "reported". No real logos: plain text site names on generic browser cards; "Fastly" as plain text on a generic edge-server node.

## Narration (real voice in `audio/`, used exactly; 34.2 s)

> Reddit, Amazon and the UK government's website went down at the same moment. June 2021. They all sat behind one CDN: Fastly. A month earlier, a hidden bug had shipped. Then one customer changed a setting, a perfectly valid one. 85% of Fastly's network started returning errors. Fastly spotted it in one minute and fixed most of it in 49. The lesson? One provider is one point of failure. That's part 7 of the biggest outages ever. Follow for part 8.

## Scenes (each cued from a word in `audio/reel.words.json`)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Series tag "BIGGEST OUTAGES EVER · 7/10". Huge hook "**1 setting** broke the web" ("1 setting" coral). Hero ≥600 px: three browser cards (Reddit, Amazon, GOV.UK as plain text) showing "503 error", all wired by lines down to one node "FASTLY" glowing coral. Motion from frame 0. |
| 1 | "Reddit, Amazon and the UK government's website went down at the same moment." | The three browser cards pop in on their names, then all flip to error at the same instant on "same moment"; kinetic "SAME MOMENT". |
| 2 | "June 2021." | Date card "8 JUN 2021 · 09:47 UTC". |
| 3 | "They all sat behind one CDN: Fastly." | Pull back: the sites hang from one shared edge layer labelled "CDN · FASTLY"; small users on the left reach the sites only through it (arrows through the CDN). Short sublabel "CDN = servers that deliver sites fast, near you". |
| 4 | "A month earlier, a hidden bug had shipped." | Calendar strip "12 MAY → 8 JUN"; a small bug icon slides into the CDN code box and stays there, dim, labelled "HIDDEN BUG · DORMANT". |
| 5 | "Then one customer changed a setting, a perfectly valid one." | One customer card with a toggle/config row flipping; a green "VALID ✓" stamp on "valid"; a pulse travels from it into the CDN and the bug lights up coral. |
| 6 | "85% of Fastly's network started returning errors." | A grid of ~20 edge-node dots; 17 turn coral (85%) in a sweep; counter 0 → 85% landing on "85%"; kinetic "ERRORS". |
| 7 | "Fastly spotted it in one minute and fixed most of it in 49." | Two timers: "DETECTED · 1 min" (stamp on "minute"), then a 0 → 49 min timer landing on "49" while the dots turn back to green (95% healthy label). |
| 8 | "The lesson? One provider is one point of failure." | Kinetic "THE LESSON". The single CDN node becomes a lilac chip "SINGLE POINT OF FAILURE"; then a second CDN node appears beside it, sites wired to both, chip "MULTI-CDN / FAILOVER". |
| 9 | "That's part 7 … Follow for part 8." | End card per series rules; teaser "Next: Google's login ran out of quota (Gmail, YouTube down)"; small copy of the frame-0 hero. |

## POST.md

Hook: "One setting broke Reddit, Amazon and gov.uk."

Caption:
> Biggest outages ever · Part 7/10
> A bug hid in Fastly's CDN for a month. Then one customer pushed a perfectly valid setting, and 85% of the network returned errors. Reddit, Amazon and gov.uk were among the sites reported down.
> Follow for part 8: the day Google's login ran out of quota.
>
> #systemdesign #cdn #softwareengineering #devops #techexplained

First comment: "Source: Fastly's own summary of the June 8, 2021 outage. Does your app depend on just one provider? 👇"
