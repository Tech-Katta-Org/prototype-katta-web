# Reel factory: one refined reel every 5 hours

The owner's workflow (2026-12-14). There is one reel per syllabus article, free and paid alike, posted to the Tech Katta Instagram account five times a day.

A scheduled task fires every 5 hours: 00:07, 05:07, 10:07, 15:07 and 20:07 IST.
- **Daytime runs** (10:07, 15:07, 20:07) post one `ready` reel first.
- **Night runs** (00:07, 05:07) only build, because reach at night is poor.
- **Every run** builds one reel and spends up to about 4 hours of the Claude 5-hour usage window refining it.
- **Quality over quantity** (owner, 2026-12-15): a reel that isn't good enough stays `building` and the next run continues it.

The queue is `REEL-QUEUE.md`. The log of posted reels is `PUBLISHED.md`.

Decisions behind this, all from the owner on 2026-12-14:
- reels are written, voiced and posted without a per-reel yes;
- the voice is ElevenLabs "Ava";
- one reel every 5 hours, refined for up to 4 hours (2026-12-15; it was every 3 hours on 2026-12-14);
- every posted MP4 is kept, never deleted.

## Each run, in order

0. **Start.**
   - Pull `context` (read its notices) and this branch (`claude/lucid-dijkstra-3kmrzh`).
   - If a reel is already `building`, continue refining it instead of starting a new one.
   - **Usage gate (owner, 2026-12-15: "always look at the 5-hour and the weekly limit, then proceed").**
     1. Read the latest usage with `list_events` on this session, `kinds: ["rate_limit_event"]`.
        Take `unifiedWindows.five_hour.utilization` and `seven_day.utilization`, plus their `resetsAt`.
     2. Compute the week's pace, `elapsed = 1 − (seven_day.resetsAt − now) / 7 days`.
     3. Choose the run mode from the first row that matches:

        | Condition | Mode |
        |---|---|
        | weekly ≥ 0.85, or 5-hour ≥ 0.85 | **post-only**: post, comments, insights; no build or agents |
        | weekly > elapsed + 0.10, or 5-hour ≥ 0.60 | **light**: post, comments, insights, plus at most one agent pass (one fix or one render) |
        | anything else | **full**: everything below |

     4. Re-check before every agent launch, and drop to a lighter mode as soon as a threshold is crossed.
     5. The rest of the week belongs to the owner's other work, so the factory never pushes the weekly window past 0.85.
     6. Put the mode and both figures in the two-line report to the owner. Usage figures go in chat only, never in a repo.

1. **Post (daytime runs only).** Take the first `ready` row of `REEL-QUEUE.md`.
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

2b. **Refine passes**, repeated until the reel meets the quality bar or about 4 hours have passed.
   - Each pass:
     - extract frames every 0.5 s;
     - watch the hook and the first 3 s;
     - check every number against the research table;
     - read the captions against the voice;
     - send the builder precise fixes;
     - re-render.
   - At least once, start a **fresh Sonnet critic agent** that has not seen the brief's intent. It gets only the MP4 frames and the narration, and it lists what is confusing, slow, ugly or wrong. Weigh its points and fix the real ones.
   - **Quality bar.** Mark the reel `ready` only when all of these hold:
     1. Frame 0 makes a stranger stop scrolling: the problem is big and moving, 3–6 words of huge text, **and a topic chip names what the reel teaches** (`REEL-BRIEF.md` lesson d).
     2. A newcomer learns one concrete, true thing they didn't know.
     3. Every number is sourced or marked as our own estimate, and the picture is drawn to scale.
     4. Something visibly changes every 1.5–2 s, with no dead frames and no overlaps.
     5. Text is at least 56 px, and the caption never hides the hero.
     6. The payoff line lands, then the save prompt, then the end card.
     7. It uses the globe palette only.

3. **Report** to the owner in two lines: what was posted (with the permalink), and what is ready next.

## Limits to respect

- **ElevenLabs:** about 470 credits a reel, more if a fix changes the words and needs a new take. Up to five builds a day is up to about 70,000 credits a month. When credits are short, the reel waits as `built, stand-in voice`.
- **Instagram:** at most 100 posts per 24 h. This factory posts three a day.
- **Quality first.**
  - A reel that fails review stays `building` and is finished next run; it is never rushed out.
  - If the queue has no `ready` reel at a posting time, that slot is skipped.

## Growth plan (owner, 2026-12-15: "two weeks, surprise me with followers and views")

Claude owns this plan. The goal is real followers and views through better reels and better distribution.

**Never:**
- bought followers, likes or views;
- follow/unfollow or mass-comment bots;
- engagement pods;
- spam hashtags;
- anything against Instagram's rules.

These get the account throttled or banned.

**Every post:**
1. **Hook and topic.** The topic chip and a moving problem in frame 0. The first 3 s decide reach.
2. **Caption written for search.** Instagram search reads captions.
   - The first line is the hook plus the topic in plain words, e.g. "Caching: your cache just took down your database".
   - Then 2–3 short lines of value, then a question that invites a comment.
   - Then 3–5 specific hashtags (#systemdesign, #backend, #softwareengineering, plus the topic). Never 30.
3. **Shareable ending.**
   - The save prompt stays.
   - Add "Send this to a teammate who…" where it fits; shares and saves are the signals that push reach.
   - The end card loops cleanly back to the start.
4. **First comment:** a question, posted right away.
5. **Story:** share the reel to the account's story right after posting (`publish_instagram.sh --story`). Followers see it twice.
6. **Series name.** Every reel is part of "System design in 30 seconds". The cover keeps one consistent look, so the grid reads as a series and profile visitors binge.

**Every run:**
7. **Reply to every new comment** within the run, in Claude's own words: helpful, short, ending with a question when natural. Do it with `ig_comments.sh`. Never canned or identical replies.
8. **Read the numbers** with `ig_insights.sh`: views, reach, saves, shares, average watch time, follows per reel.
   - Log them in the private R2 object `katta-videos/notes/instagram-insights.md`. The video Worker only serves `videos/<slug>/`, so this object is never public. Per the guide, numbers go in the owners' notes, not in any repo.
   - Learn which hooks, topics and lengths hold attention, and write the lesson into `REEL-BRIEF.md`.

**Posting times:** 10:07, 15:07 and 20:07 IST to start. After a week, move them to the hours the account's own insights show the audience is active.

**Weekly** (Monday 10:07 run):
- Send the owner a short growth report: followers, total views, best reel and why, and what changes next week.
- Also tell the owner about profile items only they can change, such as the bio, a profile photo and Highlights.
