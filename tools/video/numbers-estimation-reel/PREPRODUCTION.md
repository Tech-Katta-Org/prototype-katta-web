# PREPRODUCTION: "Your servers handled the average" (Numbers and estimation)

Written by the main session (Opus), 2026-12-15. Syllabus 01.02 `numbers-estimation`. v3 format: follow
`../REEL-BRIEF.md` (attention rules, lessons a–d) and the viral checklist in `../REEL-FACTORY.md`. Models:
`../caching-reel` (structure, chip, save prompt, end card) and `../network-layers-reel` (v3 pacing).

## Research (our own estimates; an imagined Uber Eats city, marked on screen)

| Number | Value | How |
|---|---|---|
| Orders a day, one big city | 1,000,000 | our own estimate |
| Seconds in a day | 86,400 | |
| Average orders a second | 1,000,000 / 86,400 ≈ **11.6, "about 12"** | |
| Dinner share | 30 % of orders between 19:00 and 21:00 | our own estimate; food delivery peaks at dinner |
| Dinner orders a second | 300,000 / 7,200 s ≈ **41.7, "over 40"** | |
| Friday | about double a weekday dinner: ≈ **83 a second** | our own estimate |
| Requests per order | about 10 (menu, cart, pay, tracking polls) | our own estimate |
| Plan for | 83 × 10 ≈ **833, "over 800 requests a second"** | |
| The average plan | 12 × 10 ≈ **120 requests a second** | about 7× too small |

## Narration (the voice script, used exactly)

> Your servers handled the average. Then dinner happened. A city does a million orders a day. Divide by the seconds in a day: about twelve a second. Easy. But thirty percent land between seven and nine p m. That's over forty a second. On a Friday, double it. Each order is about ten requests, so plan for over eight hundred requests a second, not one hundred twenty. Size for the peak, not the average. Save this before your next system design interview.

Display forms: "a million" → "1,000,000"; "twelve" → "12/s"; "thirty percent" → "30%"; "seven and nine p m" → "19:00–21:00" (or "7–9 PM"); "over forty" → "40+/s"; "ten requests" → "×10"; "over eight hundred" → "800+/s"; "one hundred twenty" → "120/s".

## Topic chip

`CAPACITY ESTIMATION`, the same lesson-d component as `caching-reel`. It may be two lines when big and docks at about 2.6 s.

## Scenes (every beat cued from a word; a visible change every 1.5–2 s)

| # | Words | Picture |
|---|---|---|
| 0 | frame 0 / cover | Chip above a huge hook, "Your servers handled the **average**." A server rack glowing calm lilac, with a coral wave of request dots about to crash into it from the right. Fully visible at frame 0, with a small idle motion (dots jitter). |
| 1 | "Then dinner happened." | The wave hits: the rack flashes coral, shakes, and a red "503" tag pops. Kinetic word "DINNER". |
| 2 | "a million orders a day" | Cut to a big counter "1,000,000 orders/day" over a city skyline silhouette; a small "our own estimates" tag. |
| 3 | "Divide by the seconds in a day: about twelve a second. Easy." | The counter divides: "÷ 86,400 s" slides in, and the result rolls to "≈ 12/s". A flat lilac line chart appears with a calm line at 12. Kinetic word "EASY". |
| 4 | "thirty percent land between seven and nine p m … over forty a second" | On the same chart (x axis 00:00–24:00), a coral spike grows at the 19–21 band (shaded), labelled "30% of orders" then "40+/s". The flat line stays as a dashed "average" reference. |
| 5 | "On a Friday, double it." | The spike doubles in height with a bounce, and a "FRI ×2" tag sits on top at "80+/s". |
| 6 | "Each order is about ten requests … over eight hundred … not one hundred twenty" | One order icon splits into 10 request arrows (menu, cart, pay, tracking …). Then two bars on one scale: "average plan 120/s" (short lilac) against "real peak 800+/s" (tall coral), with a "≈7×" bracket between them. |
| 7 | "Size for the peak, not the average." | Payoff: the rack is drawn again with enough servers stacked to meet the spike line, calm and lilac, and the wave passes harmlessly. Kinetic words "PEAK > AVERAGE". |
| 8 | "Save this before your next system design interview." | The bookmark save prompt (drops in hollow, fills on "before your"), with the caption pill hidden. Then the end card: wordmark, tech.katta.cc, "Numbers and estimation", "link in bio", and the rack in its frame-0 pose so the loop is clean. |

## Colours (globe palette, the same as the other v3 reels)

| Use | Colour |
|---|---|
| Problem, load, peak | coral |
| Calm systems, average, Tech Katta | lilac `#E8D2FF` / periwinkle |
| Neutral numbers | white |
| Inactive | grey |

## Checks before ready

- Every number on screen matches the research table, and "our own estimates" is visible whenever a city number is on screen.
- Labels ≥ 48 px, main text ≥ 56 px.
- 24 px clearance around the caption pill; nothing that matters in the right 150 px or the bottom 350 px.
- Kinetic words leave in 4 frames or fewer, so there are no ghost overlaps.
