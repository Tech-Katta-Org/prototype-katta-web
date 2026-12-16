# PREPRODUCTION: "287 IndiGo flights cancelled. The cause was Azure." (News reel, 16 Dec 2026)

Written by the main session (Opus), 2026-12-16. The owner asked for this reel ("Azure indigo reel"). It's a news reel:
follow `../REEL-BRIEF.md` (News reels section and the numbered rules). Scaffold the render setup from
`../outage-09-aws-dynamodb-dns-reel/` (accepted layout: art large and centred in the y 520–1357 band, kinetic words on one line
at y 475, caption pill at y 1380). Take the NEWS chip and source tag idea from `../news-2026-12-15-azure-dns-reel/`.
It is NOT part of the outages series: no "N/10" tag. Use a chip "NEWS · RECOVERY" in place of the series tag.

## Sources (primary only)

Azure status history, tracking ID **YG6T-SK8**, "Mitigated - Azure Storage experiencing issues across multiple regions"
(a preliminary statement; the PIR is due within 72 h of mitigation):
| Fact | Microsoft's wording (close) |
|---|---|
| When | 17:20 UTC 13 Dec to 04:30 UTC 14 Dec 2026 (22:50 IST Sunday to 10:00 IST Monday) |
| What | A subset of Azure Storage infrastructure in multiple regions failed; failed storage operations; dependent services (virtual machines, databases) also disrupted |
| Cause so far | The Host Agent (RDAgent), software that manages the servers behind Azure Storage, was unexpectedly terminating or failing to start; servers became unhealthy; signs of memory corruption in the agent. The exact change is still under investigation. Not a cyberattack. |
| 19:20 UTC | Deployments paused; the rate of new failures stabilised |
| 20:11 UTC (01:41 IST) | Recovery procedure validated: clear the agent's state, restart it, reset server health |
| Then | "Initial challenges with recovery tooling and permissions delayed broader automation"; manual recovery reached 7% of impacted scale units |
| 23:46 UTC (05:16 IST) | Recovery expanded across impacted infrastructure in parallel (automated) |
| 00:28 UTC | About 97.8% of affected storage nodes restored |

IndiGo (Business Standard, citing the airline and the civil aviation ministry): 287 of 2,253 IndiGo flights scheduled for Monday were
cancelled; 51,264 passengers affected; the outage hit its reservation and check-in systems.

No real logos: "IndiGo", "Microsoft Azure" are plain text. Use generic planes and boarding-pass shapes, not IndiGo's livery.

## Narration (real voice in `audio/`, used exactly)

> 287 IndiGo flights cancelled. Over 51,000 passengers hit. The cause wasn't IndiGo. It was a Microsoft Azure outage. Sunday night, Microsoft says, a small agent that runs its storage servers kept crashing. The servers went dark, and the apps on top went with them. By 1:41 am, engineers had a working fix. But their recovery tools hit permission problems, so for three and a half hours they fixed servers by hand. The lesson? Test your recovery tools before you need them. Follow for more outages, explained.

## Scenes (each cued from a word in `audio/reel.words.json`)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Chip "NEWS · RECOVERY". Hook "**287 flights** cancelled" ("287 flights" coral), sub-line "The cause: Azure". Hero ≥600 px: an airport departures board (dark, mono) with rows "CANCELLED" flashing coral, and under it a cloud-shaped server rack labelled "AZURE STORAGE" with a coral warning. Motion from frame 0. Small tag "Source: Azure status YG6T-SK8 · 14 Dec 2026". |
| 1 | "287 IndiGo flights cancelled." | Departures board rows flip to CANCELLED one by one; counter 0 → 287 lands on "cancelled". Plain text "IndiGo". |
| 2 | "Over 51,000 passengers hit." | A crowd of small passenger icons filling the band; counter "51,000+" lands on "passengers". |
| 3 | "The cause wasn't IndiGo. It was a Microsoft Azure outage." | The board's cables run down to a cloud "MICROSOFT AZURE"; IndiGo's check-in and booking boxes sit on top of it (chips "CHECK-IN", "BOOKING"); the cloud turns coral on "outage". |
| 4 | "Sunday night, Microsoft says, a small agent that runs its storage servers kept crashing." | Clock "22:50 IST · SUN". A server rack; on each server a tiny agent icon labelled "HOST AGENT"; the agents blink out and restart in a loop (crash icon), kinetic "CRASHING". |
| 5 | "The servers went dark, and the apps on top went with them." | A stack: STORAGE at the bottom goes dark, then "VMs", "DATABASES", "APPS (check-in)" above it go coral bottom-up on "went with them". |
| 6 | "By 1:41 am, engineers had a working fix." | Clock "01:41 IST"; a wrench card "FIX: clear state → restart agent" with a green check on "fix". |
| 7 | "But their recovery tools hit permission problems, so for three and a half hours they fixed servers by hand." | An automation button "RUN ON ALL SERVERS" gets a coral "PERMISSION DENIED" stamp on "permission"; then a single hand-cursor fixing servers one at a time (a grid of ~30 servers, only a few turn green), a progress bar stuck near "7%"; a clock running 01:41 → 05:16 IST on "three and a half hours". |
| 8 | "The lesson? Test your recovery tools before you need them." | Kinetic "THE LESSON". Lilac chips: "PRACTISE RECOVERY (game days)", "CHECK PERMISSIONS BEFORE THE OUTAGE"; then the automation button works and the whole grid flips green at once. |
| 9 | "Follow for more outages, explained." | End card in the Tech Katta style (as the outage reels, minus the N/10): "Follow for more outages, explained", tech.katta.cc; small copy of the frame-0 hero. |

## POST.md

Hook: "287 IndiGo flights cancelled. The cause was Azure."

Caption:
> 287 IndiGo flights cancelled. 51,000+ passengers hit. The cause was a Microsoft Azure storage outage.
>
> Microsoft says the Host Agent, software that runs the servers behind Azure Storage, kept crashing from Sunday 22:50 IST. VMs and databases on top went down with it.
> Engineers had a working fix by 01:41 IST. But recovery tooling and permission problems slowed the rollout, so for about three and a half hours servers were fixed by hand.
>
> The lesson: test your recovery tools before you need them.
>
> Microsoft is still investigating the exact change. The full review is due soon.
> Sources: Azure status history (tracking ID YG6T-SK8); Business Standard (IndiGo figures).
>
> #systemdesign #azure #indigo #devops #techexplained

First comment: "You're on call at 1 am. The fix works on one server. What do you do next? A) Script it for all servers B) Fix them by hand C) Pause all deploys D) Call for more hands. Comment a letter 👇"
