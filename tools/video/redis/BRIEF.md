# Render brief: video "Redis: one fast server, many data structures" (components/redis)

Goal: a viewer learns what Redis is, what to use each structure for, how it behaves as a cache, at the memory limit,
across a crash, a failover, a cluster and three regions, and what to say about it in a system design interview; then
reads the free article. Work in `/home/user/prototype-katta-web/tools/video/redis` (call it HERE). Base it on
`../networking-essentials` (its README and render/ code). Keep HERE self-contained with the same layout. Do not commit
or push. Render with `--jobs 2` at most.

(This session had no way to start a separate render agent, so the session that wrote the script rendered it itself
from this brief and checked the frames per 08 section 11.)

Outputs:
- `HERE/out/redis.mp4`: 1920×1080, 30 fps, H.264 yuv420p, AAC 48 kHz 192k, `+faststart`, −16 LUFS, true peak ≤ −1 dBTP.
- `HERE/out/redis.srt` and `HERE/out/contact-sheet.png`.

## Inputs
- Voice: `HERE/audio/<id>.mp3` and `.words.json` for the ten chapters in `HERE/scenes.json` (the narration is there,
  final). **Stand-in voice** (`audio/STANDIN.txt`): name the draft as such. **Never call any ElevenLabs generating tool.**
- Figures: `components--redis.json` (built from `frontend/src/figs/components/redis.jsx`) as `HERE/render/src/figs.json`;
  ids redis-onethread, redis-cache, redis-evict, redis-persist, redis-failover, redis-slots, redis-regions
  (redis-types is article-only).

## Beats (cue every beat from the word timestamps)
The beats, chapter by chapter, are the `visuals` of each scene in `HERE/scenes.json`; every one starts on a phrase of
that chapter's narration (`S.cue('…')`). In short:
1. s00 "It is Friday evening in New York …": Priya's Uber Eats app fills in from Redis (sess:77, cart:77, top:nyc), the
   database untouched, "< 1 ms each"; title "Redis" and three pills.
2. s01 "Redis is a server …": all in memory as structures; where a call's time goes; RAM is the limit; figure
   redis-onethread (one line, INCR, KEYS *, SCAN).
3. s02 "Pick the structure …": one card each for string, hash, sorted set, stream (+ plain pub/sub), geo.
4. s03 "The most common job is a cache.": joins cost ms; figure redis-cache; two writers racing; a popular key expiring.
5. s04 "Any key can have an expiry.": passive and active expiry; figure redis-evict (noeviction, then allkeys-lru);
   2,000,000 × 2 KB ≈ 4 GB.
6. s05 "Memory empties when Redis stops.": cache vs cart; figure redis-persist; fork and memory to spare.
7. s06 "A file on disk …": disk vs replica; figure redis-failover; WAIT 1 100.
8. s07 "One primary holds …": one primary's limits, three primaries; figure redis-slots; CROSSSLOT vs {user:77};
   menu:42 at 50,000 reads/s on one node.
9. s08 "Uber Eats runs in three regions …": Virginia, Frankfurt, Mumbai; figure redis-regions.
10. s09 "Let's put it together.": seven-line checklist; end card "Read the full article, free", tech.katta.cc.
Every chapter but the opening and the recap ends with `S.dimMain(tipAt)` and the "IN THE INTERVIEW" card.

## Look and layout (strict)
- tech.katta.cc dark theme; the accent is the Components peach (`--peach` #FFA24D, edge #FFD7B0). Never marigold or
  the old yellow brand values. Alert red for loss and failure, OK green for the fix, sky for the user's side.
- Content between y 120 and 930, 100 px or more at the sides; the chapter label docks top left, captions at the
  bottom. Text 28 px or more (figure labels included: 11 px × 2.56).
- One main panel at a time (`S.sequence`); motion that explains (packets, counters, bars); no music, no stock, no
  sound effects.
- Facts match the article: 16,384 slots, cart:77 → slot 14,451 (Primary C), {user:77} → 15,358, profile:77 → 3,120,
  EX 300, noeviction default, allkeys-lru samples, snapshots every 60 s lose 50 s at 0:50, everysec loses about 1 s,
  replication is asynchronous, WAIT makes loss less likely but not impossible, ~90 ms Frankfurt → Virginia.
- No model names, no other learning sites' names; no real IP addresses; Uber Eats, Priya, Leo, USD.

## Verify (required)
1. Sample frames at each beat (`render.js <id> --png …`) and `lint.js <id>`; look at them.
2. Full render (`render.js --all --jobs 2`), `compose.py`; ffprobe; loudness; duration = `timeline.json` total.
3. Contact sheet and full-size frames; fix and re-render as needed.

Report back briefly: output paths, duration, what you checked, anything unsure.
