# Caching reel (v3, attention): pre-production (Opus, 2026-12-14)

v2 was correct but slide-like. v3 follows the "Attention rules" in BRIEF.md and leads with the stampede, the trap
people feel. Research: as in v2 (git history): cache stampede and one-rebuild fix (Wikipedia "Cache stampede";
Upstash; Cloudflare "Sometimes I cache"); delete-after-write rather than overwrite (Upstash; Redis blog). Numbers are
our own estimates (shown once: "Our own estimates, not Uber's."). Source of truth.

## Narration (about 32 s)

Your cache just took down your database. Seven p m. Ten thousand people open the same Uber Eats menu. It's cached in
Redis: one millisecond each. Then the copy expires. Five thousand requests miss at the same instant, and every one of
them hits the database. It falls over. The fix: let one request rebuild the copy while the others wait for it. One
rebuild, not five thousand. And when a price changes, delete the cached copy; don't overwrite it. Save this before your
next launch.

## Voice script

```
Your CACHE / just took down your DATABASE. //
Seven p m. / Ten thousand people open the SAME Uber Eats menu. /
It's cached in Redis: / ONE millisecond each. //
Then the copy EXPIRES. / Five thousand requests miss at the SAME instant, / and every one of them hits the database. /
It falls OVER. //
The fix: / let ONE request rebuild the copy / while the others WAIT for it. / One rebuild, / not five thousand. /
And when a price changes, / DELETE the cached copy; / don't overwrite it. //
Save this before your next launch.
```

## Scenes

| # | Cue | Screen |
|---|---|---|
| 1 | frame 1 | a big database cylinder cracking under a wall of coral request dots, screen shake; huge text "Your cache did this." |
| 2 | "Seven p m" | cut: big "7:00 PM" clock; a crowd of phone dots fills the top |
| 3 | "SAME Uber Eats menu" | every dot points at one menu card "Joe's Pizza" |
| 4 | "cached in Redis" | a big Redis box between the crowd and the database catches every dot; each bounce flashes "1 ms" (white); the database sleeps (dim) |
| 5 | "EXPIRES" | a big TTL timer on the Redis copy hits 0:00 and the copy shatters |
| 6 | "Five thousand" | a huge coral "5,000" counts up; all dots fall through the empty Redis box |
| 7 | "hits the database" / "falls OVER" | the database floods, cracks, white cross, shake |
| 8 | "The fix" | hard cut to calm, huge white "THE FIX" |
| 9 | "ONE request rebuild" | rewind; one dot gets a lock icon "rebuilding" and goes down alone; the others freeze in a grey queue labelled "waiting" |
| 10 | "One rebuild, not five thousand" | huge "1" white next to a struck-out coral "5,000" |
| 11 | "WAIT for it" | the copy lands in Redis; all queued dots get it at once (white burst) |
| 12 | "price changes" | the menu card's price flips $14 → $16 in the database |
| 13 | "DELETE" / "don't overwrite" | the Redis copy "$14" is deleted (poof); a ghost "overwrite" arrow is crossed out |
| 14 | "Save this" | "Save this before your next launch." + bookmark icon |
| 15 | after the voice | end card: tech.katta.cc, "Caching", "link in bio" |

## Colours

Coral for the flood, the crack, the 5,000 and the stale price; white for the fix; periwinkle `#7E86B8` on indigo, a
`#2C3355` radial glow behind the hero; waiting dots grey `#ABA6BC`. Never green, mint, peach, yellow, red, marigold.
