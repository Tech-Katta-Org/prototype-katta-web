# Idempotency reel (v3, attention pilot): pre-production (Opus, 2026-12-14)

v2 was correct and dense but looked like a lecture slide (owner: "not attention seeking"). v3 keeps the one insight that
matters and makes it something you feel in the first second. Pilot for the other five reels. Source of truth.

## 1. Research (unchanged from v2; only what the reel claims)

| Claim | Verdict | Source |
|---|---|---|
| The charge can succeed while the reply is lost; the app can't tell and retries | true | Checkout.com idempotency docs |
| Fix: the app makes one unique key per tap and sends the same key on every retry; the server returns the first result for a key it has seen instead of charging again | true | Checkout.com; Primer docs |
| Storing keys under a unique constraint means two retries arriving at once can't both charge | true | backend-engineering-essentials, "Idempotency key patterns" |

## 2. Narration (final words, about 32 s)

You paid once. Your bank says twice. Sofia taps Pay in a subway tunnel. The payment goes through, but the reply gets
lost. So her app quietly retries, and charges her again. The fix: every tap gets a unique key, and the retry sends the
same key. The server checks: seen this key? Don't charge. Send back the first receipt. Store keys with a unique
constraint, so even two retries at once can't both win. One tap, one key, one charge. Save this before you build
checkout.

(No "tech dot katta dot cc" line: the end card and the post carry the link; the voice ends on the save prompt.)

## 3. Voice script

```
You paid ONCE. / Your bank says TWICE. //
Sofia taps Pay / in a subway tunnel. /
The payment goes THROUGH, / but the reply gets LOST. /
So her app quietly retries, / and charges her AGAIN. //
The fix: / every tap gets a unique KEY, / and the retry sends the SAME key. /
The server checks: / seen this key? / DON'T charge. / Send back the FIRST receipt. //
Store keys with a unique constraint, / so even two retries at once / can't BOTH win. //
One tap, / one key, / one charge. //
Save this before you build checkout.
```

Energetic, quicker than v2; the first two sentences punchy.

## 4. Scenes (every row is a visible change; cue word in quotes)

Hero object: **Sofia's phone, big** (about 600 px wide, centred) for most of the reel. Kinetic words appear huge
(110-140 px) above or over it.

| # | Cue | What fills the screen |
|---|---|---|
| 1 | frame 1 | the big phone's lock screen buzzing (shake), TWO bank notifications stacked: "Uber Eats  −$32.00" and again "Uber Eats  −$32.00", the second in coral; huge text above: "Charged twice." No caption pill during the hook |
| 2 | "Your bank says TWICE" | zoom into the two notifications; a coral "×2" stamps on |
| 3 | "subway tunnel" | cut: the phone now shows the Uber Eats "Pay $32.00" button, a finger tap ripple; background darkens with a tunnel arch shape |
| 4 | "goes THROUGH" | a big white tick flies from the right: "Charged $32" |
| 5 | "reply gets LOST" | the reply arrow from the server breaks mid-air (snapped line + white cross); huge word "LOST" |
| 6 | "quietly retries" | the phone shows a spinner "Retrying…" by itself |
| 7 | "charges her AGAIN" | second tick slams in, the total jumps $32 → $64 in huge coral digits, screen shake |
| 8 | "The fix" | hard cut to calm: huge white word "THE FIX" |
| 9 | "unique KEY" | a key tag `key 7f3a` (lilac chip, 72 px mono) pops onto the Pay tap |
| 10 | "SAME key" | the retry flies out carrying the identical `key 7f3a` chip; both chips pulse together |
| 11 | "seen this key?" | the server (big, right half) shows a stamp "SEEN ✓ 7f3a" |
| 12 | "DON'T charge" | the second charge tick tries to appear and is crossed out (white cross); total stays $32, huge white |
| 13 | "FIRST receipt" | the first receipt (a paper slip "$32.00 · paid") slides back to the phone |
| 14 | "unique constraint" | two retries race to the server from two sides; one slots into a single slot labelled `UNIQUE`, the other bounces off |
| 15 | "can't BOTH win" | big text "only one wins" |
| 16 | "One tap" / "one key" / "one charge" | three huge words appear one per beat, stacked, white |
| 17 | "Save this" | text "Save this before you build checkout." with a bookmark icon |
| 18 | after the voice | end card: tech.katta.cc, "Idempotency", "link in bio" |

Rules: text ≥ 56 px except the caption pill (64 px); inside x 60-1020, y 250-1480; a visible change at least every 2 s.

## 5. Colour scheme

| Role | Colour |
|---|---|
| Background | `#121218`, a subtle indigo radial glow behind the hero (`#2C3355` → transparent) for depth |
| Phone and server bodies | periwinkle `#7E86B8` frame, `#181B2C` screen |
| Pain: second charge, $64, LOST, ×2 | coral `#FF6B4A`, large and saturated |
| Fix: ticks, $32 kept, receipt, big words | white |
| Key chip | lilac `#E8D2FF` with dark text |
| Never | green, mint, peach, yellow, red, marigold |

## 6. Implementation

One Sonnet 5.5 agent at high effort, new stand-in voice. Opus reviews the first 3 seconds frame by frame (does frame 1
stop a scroll?), the contact sheet, and the cadence of changes before upload.
