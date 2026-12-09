# Render brief: Instagram reel "When Redis is full" (components/redis)

Goal: a ~33-second vertical reel for Instagram (also YouTube Shorts) that makes an engineer stop scrolling, learn one
real idea (a full Redis with the default policy refuses writes; a cache wants allkeys-lru), and visit tech.katta.cc.
Work in `/home/user/prototype-katta-web/tools/video/redis-reel/` (call it REEL). Base it on
`../networking-reel/` (README and render/ code: engine.js, kit.js, common.css, fonts/, render.js, compose.py). Keep
REEL self-contained with the same layout. Do not commit or push. Render with `--jobs 2` at most.

(This session had no way to start a separate render agent, so the session that wrote the script rendered it itself
from this brief and checked the frames per 08 section 11.)

Outputs:
- `REEL/out/redis-reel.mp4`: 1080×1920, 30 fps, H.264 High yuv420p, AAC 48 kHz 192k, `+faststart`, about −14 LUFS,
  true peak ≤ −1 dBTP.
- `REEL/out/cover.png` (the hook, readable in the grid's centre 1080×1350 crop) and `REEL/out/contact-sheet.png`.

## Inputs

- Voice: `REEL/audio/reel.mp3` and `reel.words.json`. **Stand-in voice** (`audio/STANDIN.txt`); the real clip (voice
  "Ava", same text) replaces it later. The narration (final):

  > Your Redis cache fills up, and new writes start failing. That's the default. Uber Eats caches restaurant menus in
  > Redis, with a max memory limit. When memory runs out, the default policy, no eviction, removes nothing. New writes
  > get an out of memory error. Reads still work. The fix, for a cache: all keys LRU. Redis samples a few keys and
  > removes the one read longest ago, so the write goes through. In a system design interview, say what happens at
  > the limit. Learn it free, at tech dot katta dot cc.

  **Never call any ElevenLabs generating tool.**
- No article figure: in 9:16 the landscape figure (redis-evict) is too small, so the reel draws its own vertical
  version of it.

## Beats (cue every beat from the word timestamps)

The beats with their words and visuals are in `REEL/scenes.json` (`beats`): the hook on frame 1 with a memory bar
filling to FULL; "noeviction, THE DEFAULT"; twelve menu blocks filling a frame up to max memory; the frame turning
red; menu:88 refused with an OOM error while GET still works; the policy flipping to allkeys-lru, five blocks sampled,
menu:7 (read 40 min ago) removed and menu:88 written; the "IN THE INTERVIEW" card; the end card.

## Look and layout (strict)

- tech.katta.cc identity: page #121218, cards #1C1B24, ink #FFFFFF / #D9D5E6 / #ABA6BC; accent = the Components
  peach (#FFA24D, edge #FFD7B0); alert #FF8A8A for the refused write, ok #75D079 for the fix. Never marigold or the
  old yellow brand values. Instrument Sans and Geist Mono.
- Safe area: all text inside x 60–1020, y 250–1480, at least 40 px (`render.js --audit` must be clean). Captions:
  2–4 words, 64 px bold, the spoken word in peach, centred at y ≈ 1380, none during the hook.
- No music, no stock, no sound effects. Facts as in the article: noeviction is the default and refuses writes with
  the OOM error while reads work; allkeys-lru samples a few keys and removes the least recently used of them.
- No model names, no other learning sites' names.

## Verify (required)

1. Sample frames at each beat; `--audit` clean.
2. `--video`, `--cover`, `compose.py`; ffprobe; loudness; duration = `timeline.json` total.
3. Contact sheet and the cover; fix and re-render as needed.

Report back briefly: output paths, duration, what you checked, anything unsure.
