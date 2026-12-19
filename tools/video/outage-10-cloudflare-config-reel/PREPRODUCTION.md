# PREPRODUCTION: "One permission change took down a big part of the web" (Biggest outages ever · 10/10, finale)

Written by the main session (Opus), 2026-12-19. Row o10 of the queue's "Biggest outages ever series". Script auto-approved by the owner (`../OUTAGES-SCRIPTS.md`). Build it like the other outage reels (shared `outage.js`, series tag, end card), follow every rule in `../REEL-BRIEF.md`, and scaffold from `../outage-09-aws-dynamodb-dns-reel/` (accepted layout: art large and centred in the y 520–1357 band, kinetic words on one line at y 475, caption pill at y 1380).

## Sources (primary only)

Cloudflare blog, "Cloudflare outage on November 18, 2025" (Matthew Prince):
| Fact | Source (close) |
|---|---|
| When | 18 Nov 2025; failures began 11:20 UTC; core traffic largely flowing again 14:30 UTC; all systems normal 17:06 UTC |
| Effect | Cloudflare's network failed to deliver core traffic; visitors to sites behind Cloudflare saw Cloudflare error pages (HTTP 5xx) |
| Trigger | A change to permissions in one of Cloudflare's database systems (ClickHouse) |
| Mechanism | The change made a query return duplicate rows (it now also saw the underlying tables), so the "feature file" used by Bot Management doubled in size |
| Crash | The file grew past a hard limit in the proxy software (a preallocated limit of 200 features); the proxy panicked and returned errors |
| Flicker | The file was regenerated every five minutes; depending on which database node ran the query it was good or bad, so the network recovered and failed again repeatedly, which at first looked like an attack |
| Not an attack | Cloudflare says it was not caused by a cyberattack |
| Fixes | Treat Cloudflare-generated configuration files like user input (harden ingestion), more global kill switches, review failure modes across proxy modules |

No real logos: "Cloudflare" plain text on a generic cloud. Show "200" as the limit (it's in the source).

## Narration (real voice in `audio/`, used exactly)

> A big part of the web showed Cloudflare errors for hours. November 2025. It started with one database permission change. A query returned every row twice. A config file doubled in size, past a hard limit, and Cloudflare's proxy crashed. Worse, the file was rebuilt every five minutes, so the network flickered up and down. The lesson? Validate config like code. That was the biggest outages ever. Which one should we cover next?

## Scenes (each cued from a word in `audio/reel.words.json`)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Series tag "BIGGEST OUTAGES EVER · 10/10 · FINALE". Hook "**1 permission change** broke the web" ("1 permission change" coral). Hero ≥600 px: a grid of browser cards all showing a generic "5xx error · Cloudflare" page, wired to one cloud "CLOUDFLARE" with a coral warning. Motion from frame 0. |
| 1 | "A big part of the web showed Cloudflare errors for hours." | Browser cards flip to the error page in a wave; kinetic "FOR HOURS". |
| 2 | "November 2025." | Shared date card "18 NOV 2025 · 11:20 UTC". |
| 3 | "It started with one database permission change." | A database cylinder "CLICKHOUSE" with a permissions card; one row toggles (lock icon opens) on "permission". |
| 4 | "A query returned every row twice." | A small results table: rows appear, then each row duplicates (ghost copy slides in beside it) on "twice"; kinetic "EVERY ROW TWICE". |
| 5 | "A config file doubled in size, past a hard limit, and Cloudflare's proxy crashed." | A file card "FEATURE FILE" growing; a gauge with a line "LIMIT 200"; the count jumps past it on "limit"; a proxy box "PROXY" shakes and turns coral with a crash icon on "crashed". |
| 6 | "Worse, the file was rebuilt every five minutes, so the network flickered up and down." | A 5-minute cycle clock; the file is rebuilt (good/bad alternating); the network status bar flips green-ish lilac → coral → lilac → coral on "flickered up and down"; kinetic "FLICKERING". (No green: use lilac for up.) |
| 7 | "The lesson? Validate config like code." | Kinetic "THE LESSON". The file passes through a lilac gate "VALIDATE: size · duplicates · limits" before reaching the proxy; a bad file is stopped with a coral ✗; chip "CONFIG = CODE". |
| 8 | "That was the biggest outages ever. Which one should we cover next?" | Finale end card: "BIGGEST OUTAGES EVER · COMPLETE", a 10-tile strip of the series' heroes as tiny icons (CrowdStrike, Facebook, S3, Knight, GitLab, Cloudflare regex, Fastly, Google, AWS, Cloudflare), "Which one next? Comment 👇", tech.katta.cc. |

## POST.md

Hook: "One permission change took down a big part of the web."

Caption:
> Biggest outages ever · Part 10/10 (finale)
> In November 2025 a database permission change made a query return every row twice. A config file doubled past a hard limit, Cloudflare's proxy crashed, and because the file was rebuilt every five minutes, the network kept flickering up and down for hours.
> The lesson: validate config like code.
>
> That's the series. Which outage should we break down next? Tell us in the comments.
>
> #systemdesign #cloudflare #softwareengineering #sre #techexplained
