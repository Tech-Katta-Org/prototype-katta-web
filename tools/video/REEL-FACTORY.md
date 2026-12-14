# Reel factory: one Instagram reel every 3 hours

The owner's workflow (2026-12-14). There is one reel per syllabus article, free and paid alike, posted to the Tech Katta Instagram account five times a day.

A scheduled task fires at 08:53, 11:53, 14:53, 17:53 and 20:53 IST. Each run does two things:
1. posts one reel;
2. spends the rest of the 3 hours building the next one.

The queue is `REEL-QUEUE.md`. The log of posted reels is `PUBLISHED.md`.

Decisions behind this, all from the owner on 2026-12-14:
- reels are written, voiced and posted without a per-reel yes;
- the voice is ElevenLabs "Ava";
- one reel every 3 hours, five a day;
- every posted MP4 is kept, never deleted.

## Each run, in order

0. **Start.**
   - Pull `context` (read its notices) and this branch (`claude/lucid-dijkstra-3kmrzh`).
   - If another run's reel is still `building` and was touched less than 3 hours ago, don't start a second one: post only, then stop.

1. **Post.** Take the first `ready` row of `REEL-QUEUE.md`.
   - Run `bash tools/video/publish_instagram.sh tools/video/<folder> --publish`.
   - If the local `out/` is gone (fresh container), the MP4 and cover are already in the public bucket. Do the same Graph API calls with those URLs, as described in `publish_instagram.sh`.
   - Set the row to `posted`, then commit `PUBLISHED.md` and the queue (`[skip ci]`).
   - If no row is `ready`, skip posting. **Never post a stand-in voice.**

2. **Build the next reel.** Take the first `todo` row, set it to `building` and commit.
   1. **Research.** Read the article itself if it exists: `prototype-katta-api` / `tech-katta-api` `content/articles/`, and its syllabus entry in `context/14-SYLLABUS.md`. Then check facts on the web.
      - Pick one surprising, true story with real numbers.
      - Uber Eats is the example system. Mark numbers as "our own estimates" where they are.
   2. **`PREPRODUCTION.md`.** The main session writes it, never an agent. It holds:
      - a research table with sources;
      - the narration (about 450 characters, 30–35 s);
      - the voice script;
      - the scene table, with a visible change every 1.5–2 s;
      - the colour table (globe palette).
      Follow `REEL-BRIEF.md` (attention rules and lessons a–c) and the v3 reels as models: `osi-model-reel`, `retries-reel`, `sharding-reel`.
   3. **Build.** One Sonnet agent at high effort builds it with the stand-in voice. Brief it like the v3 builds: read `REEL-BRIEF.md`, the reel's `PREPRODUCTION.md` and a model reel.
   4. **Review.**
      - Extract a frame grid with ffmpeg and look at it: frame 0, every beat, the end card.
      - Check the facts against the picture.
      - Send precise fixes to the same agent until it is right.
   5. **Voice.**
      - Run `account_get_usage` first; keep at least 1,000 credits in reserve. If there is not enough, leave the row as `built, stand-in voice`, tell the owner, and stop.
      - Otherwise generate Ava **once**: voice id `Qm3vYqvY6yNUsbo2dIyn`, `eleven_v4`, `generations_count` 1, with the narration copied exactly from `scenes.json`.
      - Save `audio/reel.mp3` and `audio/reel.words.json` (08-VIDEOS-AND-REELS section 7.4), and check that the words match `scenes.json`.
   6. **Re-render** (agent) and review again: the cover, and the timing on the real voice.
   7. **Upload.**
      - `upload_draft_r2.sh <dir> <slug>-draft "<hook>"` with `VOICE=real`. That gives the review copy at `video.katta.cc/watch/<slug>-draft`.
      - Put the MP4 and a JPEG cover in the `katta-social` bucket under `reels/`. `publish_instagram.sh` does this when it posts, but upload now so a fresh container can post without the local files.
   8. **Post kit and commit.**
      - Write `POST.md`: caption, alt text, first comment.
      - Set the row to `ready` and commit (`[skip ci]`; audio and out stay ignored), then push.

3. **Report** to the owner in two lines: what was posted (with the permalink), and what is ready next.

## Limits to respect

- **ElevenLabs:** about 470 credits a reel. Five a day is about 70,000 credits a month.
- **Instagram:** at most 100 posts per 24 h. This factory uses five.
- **Quality first.**
  - A reel that fails review stays `building` and is finished next run; it is never rushed out.
  - If the queue has no `ready` reel at a posting time, that slot is skipped.
