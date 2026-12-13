# Timeouts and retries reel (v2): pre-production (Opus, 2026-12-14)

Replaces the first retries reel (too shallow). The new idea: retries multiply across layers. Source of truth.

## 1. Research

| Claim | Verdict | Source / note |
|---|---|---|
| When several layers each retry, attempts multiply along the path (a retry storm) | true | AWS Well-Architected REL05-BP03; AWS Builders' Library, "Timeouts, retries and backoff with jitter" |
| 3 layers × (1 try + 3 retries) = 4 × 4 × 4 = 64 calls to the deepest service | arithmetic checked: app 4 attempts → API 16 → order service calls restaurant 64 times | |
| Fix 1: retry at a single layer | true (AWS, Google SRE guidance) | AWS Builders' Library |
| Fix 2: exponential backoff with jitter, so clients don't retry in lockstep; cap the attempts | true | AWS Builders' Library; REL05-BP03 |
| Fix 3: retry only errors a retry can fix (timeouts, 503 busy, 429), never 400 bad request | true | REL05-BP03 ("retry only errors that a retry can resolve") |
| Retry budgets cap the system-wide extra load | true: not claimed (no time) | DZone, "Retry budget" |
| 8 pm slow-down, the service names | our example (imagined Uber Eats) | |

## 2. Narration (final words)

One tap on Uber Eats can become sixty-four requests. Sofia's app calls the API, the API calls the order service, and
that calls the restaurant service. The restaurant service slows down. Each layer times out and retries three times. Four
tries, times four, times four: sixty-four calls, for one tap, to a server that's already struggling. Three rules stop
it. Retry at one layer only. Wait longer each time, one, two, four seconds, with random jitter so clients don't retry
together. And retry only errors a retry can fix: timeouts and server busy, never a bad request. The full lesson is at
tech dot katta dot cc.

About 112 words, 45 s.

## 3. Voice script

```
One tap on Uber Eats can become SIXTY-FOUR requests. //
Sofia's app calls the API, / the API calls the order service, / and that calls the restaurant service. //
The restaurant service SLOWS down. /
Each layer times out / and retries THREE times. //
Four tries, / times FOUR, / times FOUR: / sixty-four calls, / for ONE tap, / to a server that's already struggling. //
THREE rules stop it. /
Retry at ONE layer only. /
Wait LONGER each time, / one, / two, / four seconds, / with random JITTER / so clients don't retry together. /
And retry only errors a retry can FIX: / timeouts and server busy, / NEVER a bad request. //
The full lesson is at tech dot katta dot cc.
```

Say "API" as "A-P-I".

## 4. Scenes

One picture: **a call chain** left to right (or top to bottom if it fits better): Sofia's phone → `API` → `order
service` → `restaurant service`. Each hop shows a small counter of attempts. The big top line is the number of calls
reaching the restaurant service.

| # | Cue | Top line | Picture |
|---|---|---|---|
| 1 | frame 1 (hook, no pill) | hook text | the chain dim |
| 2 | "app calls the API" | | hops light one by one as the voice names them; one coral request walks the chain |
| 3 | "SLOWS down" | | the restaurant service gets a coral load gauge and a clock |
| 4 | "times out" | | each hop shows `timeout` and `retry ×3` |
| 5 | "Four tries" | "4" | four request dots leave the phone toward the API |
| 6 | "times FOUR" | "16" | the API fans each into four: 16 dots toward the order service |
| 7 | "times FOUR:" | "64" | 64 dots pour into the restaurant service; its gauge overflows (coral) |
| 8 | "already struggling" | "64 calls · 1 tap" | snapped line + white cross on the restaurant service |
| 9 | "THREE rules" | "3 rules" | the chain resets; a rule list area appears under it |
| 10 | "ONE layer only" | rule 1 | only the phone keeps `retry ×3`; the other hops show `retry ×0`; the count becomes "4" (white) |
| 11 | "Wait LONGER" | rule 2 | a timeline strip: waits 1 s, 2 s, 4 s with growing gaps |
| 12 | "JITTER" | | many clients' retry dots: first stacked on the same instant (coral), then scattered inside each gap (white) |
| 13 | "only errors a retry can FIX" | rule 3 | three error chips: `timeout ✓ retry`, `503 busy ✓ retry`, `400 bad request ✗ don't` |
| 14 | "NEVER a bad request" | | the 400 chip gets the cross; the restaurant service recovers (white gauge) |
| 15 | "The full lesson" | end card: tech.katta.cc, "Timeouts and retries", "link in bio" | |

Text ≥ 40 px inside x 60–1020, y 250–1480; codes and counts in Geist Mono.

## 5. Colour scheme

| Role | Colour |
|---|---|
| Background / cards | `#121218` / `#1C1B24` |
| Phone, API, services | periwinkle `#7E86B8` on indigo `#2C3355`/`#181B2C`; labels `#D9D5E6` |
| Requests multiplying, overload, synced retries, ✗ | coral `#FF6B4A` |
| Healthy state, jittered retries, ✓, the rules | white |
| Waiting / dimmed hops | grey `#ABA6BC` |
| Never | green, mint, peach, yellow, red, marigold |

## 6. Implementation

One Sonnet 5.5 agent at high effort reworks this folder (reuse what fits); new stand-in voice. Opus reviews the contact
sheet plus close frames at scenes 7, 10, 12 before upload.
