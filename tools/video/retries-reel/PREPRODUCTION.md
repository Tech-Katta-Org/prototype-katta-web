# Retries reel (v3, attention): pre-production (Opus, 2026-12-14)

v2 was correct but slide-like. v3 follows the "Attention rules" in BRIEF.md. Research: as in v2 (git history of this
file): multiplication across layers (AWS Builders' Library), retry at one layer, backoff + jitter, retry only fixable
errors (AWS Well-Architected REL05-BP03). Source of truth.

## Narration (about 30 s)

One tap. Sixty-four requests. Sofia taps Track order. Her app calls the API, the API calls orders, and orders calls
restaurants. Restaurants slows down. Every layer times out and retries three times. Four, times four, times four:
sixty-four calls, from one tap, at a server that's already drowning. The fix: retry at one layer only. Back off, one,
two, four seconds, with random jitter. And never retry a bad request. Save this before your next outage.

## Voice script

```
One TAP. / Sixty-four REQUESTS. //
Sofia taps Track order. / Her app calls the API, / the API calls orders, / and orders calls restaurants. /
Restaurants SLOWS down. / Every layer times out / and retries THREE times. //
Four, / times FOUR, / times FOUR: / SIXTY-FOUR calls, / from ONE tap, / at a server that's already DROWNING. //
The fix: / retry at ONE layer only. / Back off, / one, / two, / four seconds, / with random jitter. /
And NEVER retry a bad request. //
Save this before your next outage.
```

## Scenes (a visible change at least every 2 s)

| # | Cue | Screen |
|---|---|---|
| 1 | frame 1 | big phone, a finger tap ripple on "Track order"; a coral counter beside it already spinning up "1 → 64"; huge text "1 tap. 64 requests." |
| 2 | "Track order" | phone slides small to the top; a vertical chain drops in: API, orders, restaurants (big pills, 64 px names) |
| 3 | "slows down" | restaurants pill turns coral, a big clock ticks, the pill wobbles |
| 4 | "retries THREE" | "×3" stamps on every pill |
| 5 | "Four" / "times FOUR" / "times FOUR" | huge digits slam in one per beat: 4, 16, 64; dots multiply between the pills on each beat |
| 6 | "DROWNING" | restaurants pill floods with coral dots and cracks (snapped line + white cross), screen shake |
| 7 | "The fix" | hard cut to calm, huge white "THE FIX" |
| 8 | "ONE layer" | the ×3 stamps fly off API and orders; only the phone keeps ×3; the big number drops 64 → 4 (white) |
| 9 | "one, two, four seconds" | three big timer chips pop on the beat: 1s, 2s, 4s |
| 10 | "jitter" | a clump of retry dots bursts apart and scatters across the timeline |
| 11 | "bad request" | big chip "400 bad request" with a white cross; restaurants pill recovers to white |
| 12 | "Save this" | "Save this before your next outage." + bookmark icon |
| 13 | after the voice | end card: tech.katta.cc, "Timeouts and retries", "link in bio" |

## Colours

Coral `#FF6B4A` for the flood, the cracks and the big 64; white for the fix; periwinkle `#7E86B8` pills on indigo, a
subtle `#2C3355` radial glow behind the hero. Never green, mint, peach, yellow, red, marigold.
