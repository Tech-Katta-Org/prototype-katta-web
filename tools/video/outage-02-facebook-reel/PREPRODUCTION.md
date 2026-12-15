# PREPRODUCTION: "Facebook vanished for 6 hours" (Biggest outages ever · 2/10)

Written by the main session (Opus), 2026-12-15. Row o2 of the queue's "Biggest outages ever series". Script approved by the owner. Build it exactly like `../outage-01-crowdstrike-reel` (same series tag, end card, rules, scaffold): read that reel's PREPRODUCTION "Series rules" and reuse its components. The voice runs 42.5 s, so the change-every-1–2-s rule matters even more here.

## Sources (primary only)

Meta Engineering, "More details about the Oct. 4 Facebook outage" (engineering.fb.com, 5 Oct 2021):
| Fact | Source wording (close) |
|---|---|
| Trigger | During routine maintenance "a command was issued with the intention to assess the availability of global backbone capacity, which unintentionally took down all the connections in our backbone network" |
| Safety tool | "Our systems are designed to audit commands like these to prevent mistakes like this, but a bug in that audit tool prevented it from properly stopping the command" |
| DNS | DNS servers disable their BGP advertisements when they can't speak to the data centers; so the DNS servers became unreachable and the rest of the internet couldn't find Facebook |
| Internal tools | The total loss of DNS broke many of the internal tools normally used to investigate and fix |
| On-site | Engineers went on-site to the data centers; it took extra time to activate the secure access protocols needed to get people on-site |
| Duration | About six hours (4 Oct 2021, roughly 15:40–21:40 UTC) |

Rules: claim nothing beyond the table. Do NOT show "badges didn't work" or "doors locked" (press reports, not Meta). No real app logos: use three simple generic rounded app tiles labelled "Facebook", "Instagram", "WhatsApp" in plain text. No mocking.

## Narration (real voice in `audio/`, 42.48 s, used exactly)

> For six hours, Facebook, Instagram and WhatsApp vanished from the internet. October 4, 2021. A routine command went out to check network capacity. Instead, it cut every link in Facebook's global network. A safety tool should have blocked it, but it had a bug. Cut off from the data centers, Facebook's DNS servers took themselves offline. So nobody could find Facebook, not even its own engineers' tools. People had to go into the data centers in person, through extra security, to bring it back. The lesson? Keep a way in that doesn't run through the thing that's broken. That's part 2 of the biggest outages ever. Follow for part 3.

## Scenes (every beat cued from a word in `audio/reel.words.json`)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Series tag "BIGGEST OUTAGES EVER · 2/10". Huge hook "Facebook **vanished** for 6 hours" ("vanished" coral). Three app tiles (Facebook, Instagram, WhatsApp) ≥600 px row, greyed with a small flicker from frame 0. |
| 1 | "For six hours … vanished from the internet." | Clock counter 0 → 6 h landing on "hours"; the three tiles grey out one per name, then dissolve on "vanished". |
| 2 | "October 4, 2021." | Date card "4 OCT 2021". |
| 3 | "A routine command went out to check network capacity." | Terminal line types `check backbone capacity` with a blinking cursor; kinetic "ROUTINE". |
| 4 | "Instead, it cut every link in Facebook's global network." | Simple world map (reuse the land outline from `../request-travels-reel` if handy, else abstract dots) with lilac links between data-center dots; links go dark coral one after another, all gone by "network". |
| 5 | "A safety tool should have blocked it, but it had a bug." | Shield labelled "AUDIT TOOL" stands in the command's path; on "bug" it cracks and the command passes through. |
| 6 | "Cut off from the data centers, Facebook's DNS servers took themselves offline." | DNS server boxes lose their lines to the data centers, then switch off one by one on "offline". |
| 7 | "So nobody could find Facebook, not even its own engineers' tools." | Phone-book card `facebook.com → ???` goes blank coral; then a small "engineer laptop" whose dashboard tiles show "can't connect". |
| 8 | "People had to go into the data centers in person, through extra security, to bring it back." | Person icon walks to a data-center door with a lock + "SECURE ACCESS" label (lock opens slowly); links relight lilac one by one on "back". |
| 9 | "The lesson? Keep a way in that doesn't run through the thing that's broken." | Kinetic "THE LESSON". Two paths into the network: the main path (coral, broken) and a separate lilac path labelled "OUT-OF-BAND ACCESS" that stays lit. |
| 10 | "That's part 2 … Follow for part 3." | End card per series rules; teaser line "Next: a typo that broke half the internet (AWS S3, 2017)". |

## POST.md

Hook: "Facebook vanished for 6 hours."

Caption:
> Biggest outages ever · Part 2/10
> One routine command took Facebook, Instagram and WhatsApp off the internet for 6 hours. Even their own tools couldn't find them.
> Follow for part 3: the typo that broke half the internet.
>
> #systemdesign #softwareengineering #networking #techexplained #coding

First comment: "Source: Meta Engineering, 'More details about the Oct. 4 Facebook outage' (Oct 2021). Did your apps go down that day? 👇"
