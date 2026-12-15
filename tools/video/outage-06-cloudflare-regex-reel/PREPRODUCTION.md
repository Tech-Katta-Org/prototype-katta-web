# PREPRODUCTION: "One line of code took Cloudflare down" (Biggest outages ever · 6/10)

Written by the main session (Opus), 2026-12-15. Row o6 of the queue's "Biggest outages ever series". Script auto-approved by the owner (`../OUTAGES-SCRIPTS.md`). Build it like the other outage reels (shared `outage.js`, series tag, end card) and follow every rule in `../REEL-BRIEF.md`.

## Sources (primary only)

Cloudflare blog, "Details of the Cloudflare outage on July 2, 2019" (John Graham-Cumming, 12 Jul 2019):
| Fact | Source (close) |
|---|---|
| When | 2 Jul 2019, starting 13:42 UTC; about 27 minutes of impact |
| Trigger | A new rule in the Cloudflare WAF (web application firewall) managed rules contained a poorly written regular expression |
| Mechanism | The regex backtracked excessively (catastrophic backtracking); the core of it was `.*(?:.*=.*)` |
| Effect | CPU spiked to nearly 100% on every core handling HTTP/HTTPS traffic on Cloudflare's network worldwide; visitors to Cloudflare sites saw 502 errors |
| Why everywhere | WAF rules were deployed globally in one go (to respond fast to new threats), skipping the staged rollout used for software |
| Fixes | Cloudflare changed WAF rule deployment to a staged rollout, added regex performance profiling, and planned a regex engine with run-time guarantees |

Show the regex fragment `.*(?:.*=.*)` on screen (it's in the source). No mocking. No real Cloudflare logo: plain text "Cloudflare" on a generic cloud is fine.

## Narration (real voice in `audio/`, used exactly)

> One line of code took Cloudflare down worldwide. July 2019. Engineers pushed a new firewall rule. Inside it, a regular expression that backtracked, again and again. Every server handling web traffic hit 100% CPU. Sites showed errors for 27 minutes, because the rule went everywhere at once. The lesson? Test the worst-case input, and roll out slowly. That's part 6 of the biggest outages ever. Follow for part 7.

## Scenes (each cued from a word in `audio/reel.words.json`)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Series tag "BIGGEST OUTAGES EVER · 6/10". Huge hook "**1 line** took Cloudflare down" ("1 line" coral). Hero ≥600 px: a code card with one highlighted coral line `.*(?:.*=.*)`, behind it a world of server dots pulsing coral. Motion from frame 0. |
| 1 | "…took Cloudflare down worldwide." | Server dots across a world outline (reuse the globe component from earlier reels if it fits, else a flat dot map) turn coral in a sweep; kinetic "WORLDWIDE". |
| 2 | "July 2019." | Date card "2 JUL 2019 · 13:42 UTC". |
| 3 | "Engineers pushed a new firewall rule." | A shield card "FIREWALL RULES" with a new row sliding in, labelled "NEW RULE". |
| 4 | "Inside it, a regular expression that backtracked, again and again." | Zoom on the rule: the regex `.*(?:.*=.*)` large (mono, ≥56 px); a cursor runs along a sample input `x=xxxxxxxxxx` and keeps jumping back (loop arrows), the step counter climbing fast (1 → 1,000,000+); kinetic "BACKTRACKING". |
| 5 | "Every server handling web traffic hit 100% CPU." | A row of server gauges (5–6) needles swing to 100% coral, counter "100%" landing on "CPU". |
| 6 | "Sites showed errors for 27 minutes, because the rule went everywhere at once." | Browser cards showing "502 Bad Gateway"; a timer 0 → 27 min landing on "minutes"; then a single arrow from the rule fanning to ALL dots at the same instant, label "ALL AT ONCE". |
| 7 | "The lesson? Test the worst-case input, and roll out slowly." | Kinetic "THE LESSON". Two lilac chips on their words: "WORST-CASE INPUT TEST" (the regex gets a stopwatch ✓) and "STAGED ROLLOUT" (the fan-out now lights 1 dot → a few → all, with checks). |
| 8 | "That's part 6 … Follow for part 7." | End card per series rules; teaser "Next: one setting broke Reddit, Amazon and gov.uk (Fastly)"; small copy of the frame-0 code card. |

## POST.md

Hook: "One line of code took Cloudflare down."

Caption:
> Biggest outages ever · Part 6/10
> One regex in a firewall rule backtracked until every Cloudflare server hit 100% CPU. 27 minutes of errors, worldwide.
> Follow for part 7: one customer setting that broke the web.
>
> #systemdesign #regex #softwareengineering #cloudflare #techexplained

First comment: "Source: Cloudflare's own postmortem (July 2019). Ever written a regex you were scared of? 👇"
