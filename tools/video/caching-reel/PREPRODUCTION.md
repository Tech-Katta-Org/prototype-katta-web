# Caching reel (v2): pre-production (Opus, 2026-12-14)

Replaces the first caching reel (owner: too shallow). Order of work: research, narration, voice script, scenes, colours,
then the implementation by one Sonnet 5.5 agent. This file is the source of truth.

## 1. Research

| Claim | Verdict | Source / note |
|---|---|---|
| Cache-aside (lazy loading) is the most common pattern: the app checks the cache, on a miss reads the database and stores a copy | true | Redis blog, "Cache consistency strategies"; Upstash, "Cache invalidation" |
| A cache read takes about 1 ms, a database read tens of ms | fair order of magnitude; shown as our own estimates (1 ms / 20 ms) | standard numbers-to-know |
| A copy is saved with an expiry (TTL), here 10 minutes | true pattern; the 10 min is our choice | Redis blog |
| On a write: update the database first, then delete the cached copy | true; deleting before the write lets a read reload the old row in the gap | Upstash, "Cache invalidation" |
| Delete, don't overwrite: two concurrent updates can leave the cache holding whichever value landed last; a delete is safe to repeat | true (Facebook's memcache deletes rather than updates for this reason) | Upstash; Redis blog |
| A rare race remains even with delete-after-write; the TTL bounds it | true: not claimed in the voice (too fine for 45 s), but the TTL stays on screen | Upstash |
| Cache stampede: a hot key expires and many requests rebuild it at once, hitting the database | true | Wikipedia, "Cache stampede"; Redis (antirez) notes |
| Fix: one request rebuilds (a lock / request coalescing) while the others wait for its copy | true; also XFetch early refresh and TTL jitter (not claimed) | Upstash, "Thundering herd problem"; Cloudflare blog, "Sometimes I cache" |
| 5,000 requests at 7 pm for one menu | our own estimate | shown with "Our own estimates, not Uber's." |

## 2. Narration (final words)

Your cache can knock your database over. Here's cache-aside, the pattern most apps use, and its two traps. Sofia opens a
menu on Uber Eats. The server asks Redis first. Hit: the menu is back in one millisecond. Miss: it reads the database,
twenty milliseconds, and saves a copy for ten minutes. Trap one: the restaurant raises a price. Update the database
first, then delete the cached copy. Don't overwrite it: two racing writes can leave the old price. The next read fetches
the new one. Trap two: at seven p m a popular menu expires, and five thousand requests miss at once, all hitting the
database. The fix: one request rebuilds it, the rest wait for that copy. The full lesson is at tech dot katta dot cc.

About 126 words, 48 s.

## 3. Voice script

```
Your cache can KNOCK your database OVER. //
Here's cache-aside, / the pattern most apps use, / and its TWO traps. //
Sofia opens a menu on Uber Eats. / The server asks REDIS first. //
HIT: / the menu is back in ONE millisecond. /
MISS: / it reads the database, / TWENTY milliseconds, / and saves a copy for ten minutes. //
Trap ONE: / the restaurant raises a price. /
Update the database FIRST, / THEN delete the cached copy. /
Don't OVERWRITE it: / two racing writes can leave the OLD price. /
The next read fetches the new one. //
Trap TWO: / at seven p m / a popular menu EXPIRES, / and five thousand requests miss at once, / all hitting the database. //
The fix: / ONE request rebuilds it, / the rest WAIT for that copy. //
The full lesson is at tech dot katta dot cc.
```

Say "Redis" as "red-iss"; "cache-aside" as "cash aside"; "seven p m" as "seven P M".

## 4. Scenes (cue word in quotes)

One picture: **Sofia's phone** (top left, small) → **App server** (top centre) → below it, side by side, **Redis**
(left box with one key row) and **Database** (right, a cylinder with one row). A big line at the top shows latency or
count. A small step list may sit under the picture.

| # | Cue | Top line | Picture |
|---|---|---|---|
| 1 | frame 1 (hook, no pill) | hook text | whole picture dim; the database's load bar full and coral |
| 2 | "cache-aside" | "Cache-aside" | three step chips appear: `1 ask Redis` `2 miss → database` `3 save a copy` |
| 3 | "Sofia opens" | | phone shows "Joe's Pizza · menu"; a coral request travels phone → app server |
| 4 | "asks Redis" | | arrow app → Redis; chip 1 lights |
| 5 | "HIT" | "1 ms" | Redis row `menu:812 → {…}` lights; a white reply returns to the phone |
| 6 | "MISS" | "20 ms" (counts up) | the Redis row empties (`menu:812 → (none)`); chip 2 lights; request goes to the database; the database row `menu:812 · $14` lights |
| 7 | "saves a copy" | "20 ms" | chip 3 lights; the row is copied back into Redis with `TTL 10:00` |
| 8 | "Trap ONE" | "Trap 1 · stale price" | chips fade |
| 9 | "raises" | | the database row changes to `$16`; Redis still shows `$14` in coral |
| 10 | "database FIRST" | | step tag `① update DB` on the database |
| 11 | "delete" | | step tag `② delete key`; the Redis row is struck out and disappears |
| 12 | "OVERWRITE" | "Overwrite race" | a small inset: two writers A `$15` and B `$16`; B lands first, A lands last; cache `$15`, database `$16`, cache value coral; a white cross over the inset at "old price" |
| 13 | "next read" | "1 ms" | inset gone; a read misses, fetches `$16`, Redis row `$16` (white) |
| 14 | "Trap TWO" | "Trap 2 · stampede" | |
| 15 | "seven p m" | "7:00 PM" | the TTL counts down to `0:00` and the Redis row vanishes |
| 16 | "five thousand" | "5,000" | a swarm of dots hits Redis, falls through to the database; the database load bar turns coral and overflows; "Our own estimates, not Uber's." appears |
| 17 | "The fix" | "1 rebuild" | one dot carries a lock tag `rebuilding`; the other dots stop at Redis in a queue labelled `waiting`; the database load drops to one request |
| 18 | "wait for that copy" | | the Redis row returns; every waiting dot gets a white reply at once |
| 19 | "The full lesson" | end card: tech.katta.cc, "Caching", "link in bio"; picture dimmed behind | |

Text ≥ 40 px inside x 60–1020, y 250–1480; keys and values in Geist Mono.

## 5. Colour scheme

| Role | Colour |
|---|---|
| Background / cards | `#121218` / `#1C1B24` |
| App server, Redis, database bodies | periwinkle `#7E86B8` on indigo `#2C3355`/`#181B2C`; tell them apart by shape (box, box with key row, cylinder) and label, not hue |
| Labels | `#D9D5E6`; values white |
| Step chips | dim `#2C3355` / lit `#7E86B8` with white text |
| Request in flight, stale value, overload | coral `#FF6B4A` |
| Reply, fresh value, the rebuilt copy | white |
| Waiting dots | grey `#ABA6BC` |
| Never | green, mint, peach, yellow, red, marigold |

## 6. Implementation

One Sonnet 5.5 agent at high effort rebuilds this folder (reuse what fits from the first version); new stand-in voice.
Opus reviews the contact sheet plus close frames at scenes 7, 12, 17 before upload.
