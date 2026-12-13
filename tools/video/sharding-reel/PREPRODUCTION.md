# Sharding reel (v2): pre-production (Opus, 2026-12-14)

Replaces the first sharding reel (owner: right look, too little substance). Source of truth for the build.

## 1. Research

| Claim | Verdict | Source / note |
|---|---|---|
| The shard key decides which shard gets each row, and so decides load balance and which queries are cheap | true | MongoDB manual, "Choose a shard key" |
| A key with skewed frequency (city: New York far bigger) makes a hot shard | true (frequency of the key) | MongoDB manual |
| A hashed key spreads writes evenly | true, given many distinct values | MongoDB manual |
| A query that doesn't include the shard key must ask every shard and merge (scatter-gather); it waits for the slowest | true | MongoDB manual ("broadcast the query to all shards and then merge the results") |
| Sharding by the field the dominant query filters on (customer id) routes that query to one shard | true; a few huge customers could still skew (not claimed) | MongoDB manual example (user_id) |
| 30,000 order writes/s, 10,000 per database, 40% New York | our own estimates | shown with "Our own estimates, not Uber's." |
| 30,000 / 4 = 7,500; 40% of 30,000 = 12,000 > 10,000 | arithmetic checked | |

## 2. Narration (final words)

Sharding is easy. The shard key is the hard part. Uber Eats writes thirty thousand orders a second; one database takes
ten thousand. So we split orders across four shards, and the key decides which shard gets each order. Try city: New
York gets forty percent, twelve thousand writes, and its shard falls over. Try order id, hashed: every shard gets
seventy-five hundred. Even. But Sofia opens her past orders, and they're scattered, so the app asks all four shards and
waits for the slowest. Try customer id, hashed: writes still spread evenly, and all of Sofia's orders live on one shard.
One query, one shard. Pick a key that spreads writes evenly and that your busiest query already has. The full lesson is
at tech dot katta dot cc.

About 130 words, 50 s.

## 3. Voice script

```
Sharding is EASY. / The shard KEY is the hard part. //
Uber Eats writes thirty thousand orders a second; / one database takes TEN thousand. /
So we split orders across FOUR shards, / and the key decides which shard gets each order. //
Try CITY: / New York gets forty percent, / TWELVE thousand writes, / and its shard falls OVER. //
Try ORDER id, hashed: / every shard gets seventy-five hundred. / EVEN. /
But Sofia opens her PAST orders, / and they're SCATTERED, / so the app asks ALL four shards / and waits for the SLOWEST. //
Try CUSTOMER id, hashed: / writes still spread evenly, / and ALL of Sofia's orders live on ONE shard. /
One query, / one shard. //
Pick a key that spreads writes evenly / AND that your busiest query already has. //
The full lesson is at tech dot katta dot cc.
```

## 4. Scenes

One picture: **four shards** in a row (cylinders, labelled S1–S4), each with a load bar and a dashed limit line at
10,000/s; above them a **key card** (`shard = f(key)`) that changes per try; Sofia's phone appears for the read test.
The top line holds the current number or verdict. A scorecard row at the bottom keeps the result of each try:
`city ✗ hot shard` · `order id ✗ scatter reads` · `customer id ✓`.

| # | Cue | Top line | Picture |
|---|---|---|---|
| 1 | frame 1 (hook, no pill) | hook text | four shards dim, a key icon above them |
| 2 | "thirty thousand" | "30,000 writes/s" (counts up) | one big database, load bar over its `limit 10,000/s` line (coral); "Our own estimates, not Uber's." |
| 3 | "FOUR shards" | "4 shards" | the database splits into S1–S4, each with its own limit line |
| 4 | "the key decides" | | key card appears: `order → shard = f(key)`; one order dot drops through it into a shard |
| 5 | "Try CITY" | "key = city" | key card shows `city`; shard labels New York / Chicago / LA / Miami |
| 6 | "forty percent" | "12,000" on New York | bars rise to 12,000 / 7,500 / 6,000 / 4,500 (shares 40 / 25 / 20 / 15 %) |
| 7 | "falls OVER" | | New York's bar crosses the line, coral; snapped line + white cross on its shard; scorecard `city ✗ hot shard` |
| 8 | "ORDER id" | "key = hash(order_id)" | labels change to hash ranges; bars settle even at 7,500, white |
| 9 | "EVEN" | "7,500 each" | a white tick on the bars |
| 10 | "PAST orders" | "My orders" | Sofia's phone appears with "Past orders"; her five order dots are shown inside S1, S2, S3, S4, S2 |
| 11 | "asks ALL four" | "4 shards asked" | four coral request lines fan out from the app to every shard; the replies come back one by one |
| 12 | "SLOWEST" | "waits for the slowest" | the last reply (S3) arrives late with a clock; scorecard `order id ✗ scatter reads` |
| 13 | "CUSTOMER id" | "key = hash(customer_id)" | labels change; bars stay even at 7,500 (white) |
| 14 | "ONE shard" | "1 shard asked" | all five of Sofia's order dots gather in S2; one white request line to S2 only, one reply |
| 15 | "One query" | | scorecard `customer id ✓` |
| 16 | "Pick a key" | rule card: "Spreads writes evenly + your busiest query has it" | the scorecard stays visible |
| 17 | "The full lesson" | end card: tech.katta.cc, "Sharding", "link in bio" | |

Text ≥ 40 px inside x 60–1020, y 250–1480; key names in Geist Mono.

## 5. Colour scheme

| Role | Colour |
|---|---|
| Background / cards | `#121218` / `#1C1B24` |
| Shards and the database | periwinkle `#7E86B8` bodies, slightly lighter top ellipse; bar tracks `#181B2C` |
| Limit line and tag | dashed `#ABA6BC`; tag lights white when spoken |
| Load bars under the limit | white |
| Over the limit, scatter request lines, ✗ marks | coral `#FF6B4A` |
| Single-shard request, ✓ marks, rule card text | white |
| Sofia's order dots | `#E8D2FF` (small accent) |
| Never | green, mint, peach, yellow, red, marigold |

## 6. Implementation

One Sonnet 5.5 agent at high effort reworks this folder (keep what fits from v1, which the owner liked visually); new
stand-in voice. Opus reviews the contact sheet plus close frames at scenes 7, 11, 14 before upload.
