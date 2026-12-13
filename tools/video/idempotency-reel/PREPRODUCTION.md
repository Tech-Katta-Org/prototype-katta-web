# Idempotency reel (v2): pre-production (Opus, 2026-12-14)

Replaces the first idempotency reel (too shallow: it showed that a key helps, not how it works). Source of truth.

## 1. Research

| Claim | Verdict | Source / note |
|---|---|---|
| A reply can be lost after the charge succeeded; the client can't tell, so it retries | true | standard; Checkout.com idempotency docs |
| The client generates one random key per user action (per tap on Pay) and resends the same key on every retry | true | Checkout.com; Primer docs |
| Check-then-insert is unsafe: two concurrent requests both see no key and both charge | true | "Your API will be called twice" (levelup); backend-engineering-essentials patterns |
| Safe: claim the key first with an atomic insert under a unique constraint (or Redis SET NX); only one insert can win | true | same; "INSERT … ON CONFLICT DO NOTHING" |
| Three states: absent → in flight → complete. Complete: replay the saved result. In flight: tell the client to wait / retry later (409) | true | backend-engineering-essentials; Checkout.com (other requests get 409) |
| Keys are kept about 24 hours, then pruned | true, common default | several provider docs |
| Same key with a different body should be rejected | true: not claimed (no time) | |
| $32 order | our example | |

## 2. Narration (final words)

Your app retried a payment. Did you just charge twice? Sofia taps Pay on Uber Eats in the subway. The charge goes
through, but the reply is lost, so the app retries. The fix is an idempotency key. The app makes one random key when
Sofia taps Pay, and sends the same key on every retry. The server first inserts that key into a table with a unique
constraint. Insert works: charge the card, then save the result next to the key. Insert fails: it's a repeat. If the
result is saved, return it. If the first is still running, tell the app to wait. Only one insert can win, so even two
retries at once can't both charge. Keep keys for a day. The full lesson is at tech dot katta dot cc.

About 133 words, 50 s.

## 3. Voice script

```
Your app RETRIED a payment. / Did you just charge TWICE? //
Sofia taps Pay on Uber Eats in the subway. /
The charge goes THROUGH, / but the reply is LOST, / so the app retries. //
The fix is an idempotency KEY. //
The app makes ONE random key when Sofia taps Pay, / and sends the SAME key on every retry. //
The server FIRST inserts that key into a table / with a UNIQUE constraint. //
Insert WORKS: / charge the card, / then save the result next to the key. /
Insert FAILS: / it's a REPEAT. /
If the result is saved, / return it. / If the first is still RUNNING, / tell the app to wait. //
Only ONE insert can win, / so even two retries at once / can't BOTH charge. //
Keep keys for a day. //
The full lesson is at tech dot katta dot cc.
```

Say "idempotency" as "eye-dem-POH-tent-see".

## 4. Scenes

One picture: **Sofia's phone** (left) and the **payment server** (right) with a request lane and a reply lane between
them; under the server a **keys table** with columns `key | status | result`; the card network as a small "card" icon
the server charges. Top line: the amount charged or the current state.

| # | Cue | Top line | Picture |
|---|---|---|---|
| 1 | frame 1 (hook, no pill) | hook text | phone with "Pay $32.00", server, empty table dim |
| 2 | "taps Pay" | "charged $0" | coral request travels to the server |
| 3 | "goes THROUGH" | "charged $32" | the card icon ticks |
| 4 | "reply is LOST" | | the white reply snaps in a "tunnel" (snapped line + white cross) |
| 5 | "app retries" | "charged $64?" (coral, with a question mark) | a second request travels; a ghost second charge flickers coral, then rewinds: "without a key" |
| 6 | "idempotency KEY" | "Idempotency key" | rewind to the start; "charged $32" |
| 7 | "random key" | | the phone shows `key: 7f3a9c` being created at the tap (Geist Mono) |
| 8 | "SAME key" | | both the first request and the retry carry the tag `7f3a9c` |
| 9 | "inserts" | "1 insert key" | step chip; the table gets a row `7f3a9c · running · –`; a `UNIQUE(key)` badge on the table |
| 10 | "Insert WORKS" | "2 charge, save" | card ticks; the row becomes `7f3a9c · done · paid $32` |
| 11 | "Insert FAILS" | "Repeat" | the retry's insert bounces off the `UNIQUE` badge (white cross on the insert, not on the server) |
| 12 | "result is saved" | | the saved result `paid $32` travels back to the phone (white); the phone shows "Done" |
| 13 | "still RUNNING" | | a variant: row status `running`; the server answers `409 · wait and retry`; the phone shows a small clock |
| 14 | "Only ONE insert" | "charged $32" | two inserts with the same key race to the table; one lands, the other bounces |
| 15 | "Keep keys for a day" | | the row gets `expires in 24 h` |
| 16 | "The full lesson" | end card: tech.katta.cc, "Idempotency", "link in bio" | |

Text ≥ 40 px inside x 60–1020, y 250–1480. Keys and table cells in Geist Mono. Don't label a button "Paid" (no
free/paid labels): use "Done"; "paid $32" may appear in the table as data.

## 5. Colour scheme

| Role | Colour |
|---|---|
| Background / cards | `#121218` / `#1C1B24` |
| Phone, server, table | periwinkle `#7E86B8` outlines on indigo `#2C3355`/`#181B2C`; table cells `#181B2C` |
| Key tag | light lilac `#E8D2FF` chip with dark text (the one accent) |
| Request in flight, the double charge, lost reply | coral `#FF6B4A` |
| Saved result, "Done", the winning insert | white |
| Waiting (409) | grey `#ABA6BC` clock |
| Never | green, mint, peach, yellow, red, marigold |

## 6. Implementation

One Sonnet 5.5 agent at high effort reworks this folder (reuse what fits); new stand-in voice. Opus reviews the contact
sheet plus close frames at scenes 9, 11, 13 before upload.
