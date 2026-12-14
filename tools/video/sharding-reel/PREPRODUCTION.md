# Sharding reel (v3, attention): pre-production (Opus, 2026-12-14)

v2 was correct but slide-like. v3 follows the "Attention rules" in BRIEF.md: lead with the melting shard. Research: as
in v2 (git history): skewed keys make hot shards, hashed keys spread writes, querying by the shard key hits one shard
(MongoDB manual, "Choose a shard key"). Numbers are our own estimates (shown once). Source of truth.

## Narration (about 32 s)

We split the database into four. One still caught fire. Uber Eats shards orders by city. New York is forty percent of
all orders: twelve thousand writes a second, on a shard that takes ten thousand. Three shards fine, one melting. So
shard by a hash of the customer id instead. Writes spread evenly, seventy-five hundred each, and all of Sofia's orders
sit on one shard, so her order history is one query, not four. Pick the key your busiest query already has. Save this
before you shard.

Accuracy (Opus review): New York 40% = 12,000 > 10,000; the other three share 60% = 18,000, about 6,000 each
(Chicago 7,500, LA 6,000, Miami 4,500): under the limit, so "fine", not "idle". Draw every bar to scale against the
10,000 limit line.

## Voice script

```
We split the database into FOUR. / One still caught FIRE. //
Uber Eats shards orders by CITY. / New York is FORTY percent of all orders: /
TWELVE thousand writes a second, / on a shard that takes TEN thousand. /
Three shards FINE, / one MELTING. //
So shard by a hash of the CUSTOMER id instead. /
Writes spread EVENLY, / seventy-five hundred each, /
and all of Sofia's orders sit on ONE shard, / so her order history is ONE query, / not four. //
Pick the key your busiest query already HAS. //
Save this before you shard.
```

## Scenes

| # | Cue | Screen |
|---|---|---|
| 1 | frame 1 | four big shard cylinders; three cool and dim, one (New York) glowing coral, cracking, shaking; huge text "3 fine. 1 on fire." |
| 2 | "by CITY" | city labels stamp onto the shards: New York, Chicago, LA, Miami |
| 3 | "FORTY percent" | a huge "40%" over New York; order dots pour mostly into it |
| 4 | "TWELVE thousand" / "TEN thousand" | New York's bar shoots past a dashed limit line; big "12,000 > 10,000" in coral |
| 5 | "one MELTING" | New York cracks (snapped line + white cross), shake; the other three show small bars |
| 6 | "CUSTOMER id" | hard cut to calm; the labels flip to hash ranges; a key chip "hash(customer_id)" |
| 7 | "EVENLY" | all four bars level at 7,500 (white), a tick on each |
| 8 | "Sofia's orders" | Sofia's five order dots fly into one shard (S2), which rings white |
| 9 | "ONE query, not four" | one big white arrow to S2; beside it, a ghost of four coral arrows crossed out |
| 10 | "busiest query" | huge rule text "Shard by what you query." |
| 11 | "Save this" | "Save this before you shard." + bookmark icon |
| 12 | after the voice | end card: tech.katta.cc, "Sharding", "link in bio" |

## Colours

Coral for the hot shard, the overflow and the four-way scatter; white for the even bars and the one-shard read;
periwinkle `#7E86B8` shards on indigo, a `#2C3355` radial glow. Never green, mint, peach, yellow, red, marigold.
