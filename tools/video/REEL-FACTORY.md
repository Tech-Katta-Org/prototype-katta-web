# Reel factory: one refined reel every 5 hours

The owner's workflow (2026-12-14). There is one reel per syllabus article, free and paid alike, posted to the Tech Katta Instagram account three times a day.

A scheduled task fires every 5 hours: 00:07, 05:07, 10:07, 15:07 and 20:07 IST.
- **Posting** happens in a separate scheduled task at 12:37, 18:37 and 21:37 IST (changed 2026-12-15). The 5-hour runs only refine the next reel and build new ones.
- **Every run** builds one reel and spends up to about 4 hours of the Claude 5-hour usage window refining it.
- **Quality over quantity** (owner, 2026-12-15): a reel that isn't good enough stays `building` and the next run continues it.

The queue is `REEL-QUEUE.md`. The log of posted reels is `PUBLISHED.md`.

Decisions behind this, all from the owner on 2026-12-14:
- reels are written, voiced and posted without a per-reel yes;
- the voice is ElevenLabs "Ava";
- one reel every 5 hours, refined for up to 4 hours (2026-12-15; it was every 3 hours on 2026-12-14);
- every posted MP4 is kept, never deleted.

## The daily plan (owner, 2026-12-15; series change in the evening)

**Owner, 2026-12-15 evening:** post the article reels already made on the schedule below, and from now on make every new reel in the **"How big tech handles it"** series. Each one is a vivid real scenario plus how a named company's system copes; the owner's example is a concert ending, so thousands in one area request an Uber at once. Topics, with their primary sources, are in `BIG-TECH-TOPICS.md` and the queue's "Big tech series" table. No new single-concept article reels are built.

**Paused builds (owner, 2026-12-15 night):** one series at a time, and every reel's topic is agreed with the owner before it is made. Until then only the reels already made are posted, and the build runs (the factory task) are disabled. The owner chose **Biggest outages ever** first and approved its 10 topics (2026-12-15); they are the queue's "Biggest outages ever series" table, with the series tag and closing line every reel carries. Big tech handles it and big migrations come after it, with topics agreed the same way.

Posting slots (IST):
- **09:07:** a reviewed cheat-sheet carousel; otherwise a bonus reel if the stock allows.
- **12:37:** a series reel (the outages series now) when one is `ready`, in series order, otherwise the next `ready` article reel.
- **18:37:** the news reel if one was made today; otherwise as at 12:37. Post earlier once it passes review and is 2 h after the last post.
- **21:37:** as at 12:37.

Every reel goes through the same steps:
1. research from primary sources;
2. the main session writes `PREPRODUCTION.md` and the narration;
3. the voice is generated once;
4. a Sonnet agent builds it;
5. review, then a critic pass;
6. post.

What each 5-hour run does (all of it subject to the usage gate and the weekly pace):

| Run (IST) | Job |
|---|---|
| 00:07 | Build big-tech series reel A |
| 05:07 | Build big-tech series reel B; refine A |
| 10:07 | **News**: research the last 24–48 h. Build a news reel only for a strong, well-sourced story; otherwise build the next series reel. |
| 15:07 | Finish the day's reel (critic, upload, ready); make or review the next carousel |
| 20:07 | Refine the next day's reels and carousel |

**Big-tech series rules:**
- Facts only from the company's own engineering blog, talk, paper or official statement. Say "Uber says…", and give the year when the source is old ("Uber described this in 2016").
- Never guess how a company works, and never present speculation as fact.
- The hook is the scene with a number or a name: "50,000 people leave a stadium…".
- The lesson is a system-design concept (geo-sharding, pre-scaling, queues, rate limiting…), not trivia. The chip names it.
- 20–25 s (the v4 growth rules). The caption names the company, the scenario and the concept, so it is found in search.

**News reel rules:**
- Facts only from primary sources: the company's status page, postmortem or engineering blog, or reputable tech press. Cite them in the research table.
- No speculation presented as fact. Say "the company says…".
- Never mock the company or the engineers.
- The hook names the company and the event, for example "AWS went down for 15 hours. Here's the one-line bug."
- The topic chip names the concept, and the caption links it to the matching Tech Katta lesson.

## Each run, in order

0. **Start.**
   - Pull `context` (read its notices) and this branch (`claude/lucid-dijkstra-3kmrzh`).
   - If a reel is already `building`, continue refining it instead of starting a new one.
   - **Usage gate** (owner, 2026-12-15).
     - Read the latest usage with `list_events` on this session, using `kinds: ["rate_limit_event"]`. Take `unifiedWindows.five_hour.utilization` and `seven_day.utilization`.
     - Run normally until either value reaches **0.95**. From then on, a run only posts and saves insights, and builds nothing until the window resets.
     - Re-check before every build hand-off and every review pass.
     - **Self-scheduling around resets** (owner, 2026-12-15: "you work automatically; schedule triggers for yourself for limit resets"):
       - When the 5-hour window reaches 0.95, stop and schedule `send_later` at its `resetsAt` plus 3 minutes, with "resume the factory: continue <reel> from <step>". When the weekly window reaches 0.95, do the same at the weekly `resetsAt`.
       - A posting slot missed during a limit is posted on resume, but never within 2 hours of another post.
     - **Use the window, don't waste it.** Usage left in a 5-hour window is lost at its reset. When the 5-hour window is under 0.95 shortly before its reset and the weekly pace allows, use it to build ahead: keep at least 3 article reels `ready`.
     - **Weekly pace** (2026-12-15): a reel costs about 5% of the weekly window. When the stock of `ready` article reels covers the days until the weekly reset (2 a day), build only the daily news reel and save the rest of the week for it, so the 95% line is never hit before the reset.
     - Put both figures in the two-line report to the owner. They go in chat only, never in a repo.

1. **Post** (the posting task at 12:37, 18:37 and 21:37 IST only). Take the first `ready` row of `REEL-QUEUE.md`.
   - Run `bash tools/video/publish_instagram.sh tools/video/<folder> --publish`.
   - If the local `out/` is gone (fresh container), the MP4 and cover are already in the public bucket. Do the same Graph API calls with those URLs, as described in `publish_instagram.sh`.
   - Set the row to `posted`, then commit `PUBLISHED.md` and the queue (`[skip ci]`).
   - If no row is `ready`, skip posting. **Never post a stand-in voice.**

1b. **Refine the next reel to post** (owner, 2026-12-15: "continuously refine the reel that is going to be posted next"). This comes before building.
   - Take the first `ready` row still in the queue after this run's post.
   - Render it locally and review frames every 0.5 s against the quality bar and the viral checklist below.
   - Send real fixes to a Sonnet session. Re-render, re-upload (draft and `katta-social`), and re-check `POST.md`.
   - Repeat while there is time before its slot. If it already meets every point, say so in the report and move on to building.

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
   3. **Build in a Sonnet session** (owner, 2026-12-15: "use Sonnet 5.5 sessions, Opus is the master"). This keeps the Opus context small and saves usage.
      - The main session (Opus) only researches, writes the words, decides, reviews and voices.
      - Commit and push `PREPRODUCTION.md` first.
      - Start the build with `create_session`:
        - `model: "sonnet"`, `effort: "high"`;
        - `source_url` set to this repo, `source_revision` and `outcome_branch` both `claude/lucid-dijkstra-3kmrzh`;
        - a complete brief, saying to read `REEL-BRIEF.md`, the reel's `PREPRODUCTION.md` and a model reel; build directly against the real voice already in `audio/` (Opus generates it once, before the build; no stand-in pass); follow why-comments (CLAUDE.md rule 9); commit code only (never `audio/` or `out/`) and push; then call `send_message` to the main session with a short report. The main session's id is in `get_session`.
      - While the build runs, Opus does nothing else for the reel. It ends its turn, and the report wakes it.
   4. **Review.**
      - Pull, then render locally (`prep_data`, `--video`) and extract a frame grid with ffmpeg: frame 0, every beat, the end card. Rendering locally costs compute, not tokens.
      - Check the facts against the picture.
      - Send precise fixes to the same Sonnet session with `send_message` until the reel is right.
   5. **Voice.**
      - Run `account_get_usage` first; keep at least 1,000 credits in reserve. If there is not enough, leave the row as `todo`, tell the owner, and stop: no build starts without the real voice.
      - Otherwise generate Ava **once**: voice id `Qm3vYqvY6yNUsbo2dIyn`, `eleven_v4`, `generations_count` 1, with the narration copied exactly from `scenes.json`.
      - Save `audio/reel.mp3` and `audio/reel.words.json` (08-VIDEOS-AND-REELS section 7.4), and check that the words match `scenes.json`.
   6. **Re-render** with the real voice, locally or through the Sonnet session if timing fixes are needed, and review again: the cover, and the timing on the real voice.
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
     - send the Sonnet session precise fixes;
     - re-render.
   - At least once, run a **fresh Sonnet critic** (a short Agent call, or a new Sonnet session) that has not seen the brief's intent. It gets only the MP4 frames and the narration, and it lists what is confusing, slow, ugly or wrong. Weigh its points and fix the real ones.
   - **Quality bar.** Mark the reel `ready` only when all of these hold:
     1. Frame 0 makes a stranger stop scrolling: the problem is big and moving, 3–6 words of huge text, **and a topic chip names what the reel teaches** (`REEL-BRIEF.md` lesson d).
     2. A newcomer learns one concrete, true thing they didn't know.
     3. Every number is sourced or marked as our own estimate, and the picture is drawn to scale.
     4. Something visibly changes every 1.5–2 s, with no dead frames and no overlaps.
     5. Text is at least 56 px, and the caption never hides the hero.
     6. The payoff line lands, then the save prompt, then the end card.
     7. It uses the globe palette only.

3. **Report** to the owner in two lines: what was posted, and what is ready next. **After every post, send the owner the links right away** (owner, 2026-12-15): the Instagram reel permalink, the story permalink and the review copy at `video.katta.cc/watch/<slug>-draft`.

## Limits to respect

- **ElevenLabs:** about 470 credits a reel, more if a fix changes the words and needs a new take. Up to five builds a day is up to about 70,000 credits a month. When credits are short, the next build waits until credits return.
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
7. **Reply to real comments** (owner, later on 2026-12-15: "do anything and everything to grow the account"; this replaces the earlier no-reply rule). Every factory and posting run runs `ig_comments.sh list` and replies to each unanswered comment by a real person with `ig_comments.sh reply`:
   - a short, specific, helpful answer in the account's voice, ending with a question when it fits, because replies keep the thread and the reel's engagement going;
   - prioritise the first hour after a post;
   - never reply to spam, bots or abuse, never argue, never promise anything the site doesn't do, and never ask for follows in a reply.
8. **Read the numbers** with `ig_insights.sh`: views, reach, saves, shares, average watch time, follows per reel.
   - Log them in the private R2 object `katta-videos/notes/instagram-insights.md`. The video Worker only serves `videos/<slug>/`, so this object is never public. Per the guide, numbers go in the owners' notes, not in any repo.
   - Learn which hooks, topics and lengths hold attention, and write the lesson into `REEL-BRIEF.md`.

**v4 growth rules** (owner, 2026-12-15: "do everything to gain followers"; from the first day's insights). They override the checklist below where they differ:
- **20–25 s, one idea.** Day 1: average watch was 4–13 s on 33–35 s reels. The best reel (request-travels, v3 hook) held 3x longer than the weakest. Shorter reels raise completion, which is the main reach signal. The narration is about 55–65 words.
- **The payoff in second 1.** The surprising number or claim is spoken and shown in the first second. Context comes after.
- **A change every 1–2 s.** No beat holds for more than 2 s without new motion or text.
- **Shareable angle first.** Pick the angle a viewer would forward: an interview trap, "the bug that took down prod", "it's always DNS". The caption's send line names the person ("Send this to your teammate who…").
- **News within 6–12 h.** Build as soon as the provider's status page has the facts, and post as soon as the reel passes review; don't wait for a slot. Two posts are still at least 2 h apart.
- **Cliffhanger now and then.** End some reels with "Part 2 tomorrow" (and post it), to give a reason to follow.
- **Cross-post** every reel to YouTube Shorts, and to LinkedIn once its token exists, as soon as credentials are set.
- **Test Hinglish** once after the weekly reset: the same reel in English and in Hinglish. Keep whichever wins on watch time and sends.
- **Collab posts** with real creators in the niche, once the owner names them.

**Viral checklist** (research of 2026-12-15; apply it to every reel and every caption):
1. **What Instagram ranks.** Mosseri (January 2025) named three top signals: watch time, likes per reach and sends per reach.
   - So every reel needs a line worth forwarding to a friend; "Send this to…" goes in the caption.
   - Track average watch time and the 3-second view rate in insights.
2. **The first test audience.** A new reel goes first to a small audience of non-followers, and the first 3 seconds decide whether it spreads.
   - Frame 0 has the hook as big text with no fade-in, a moving problem, and the topic chip.
   - Most people watch muted, so the text must tell the story on its own.
3. **Short and loopable.** Aim for 25–35 s, because a higher completion rate means more reach.
   - The end card should loop cleanly into frame 0, so a rewatch counts.
   - Cut any beat that doesn't move the story.
4. **Original only.** Instagram favours original content. Never reuse other people's clips, and post no watermarks from other apps.
5. **Captions for search.**
   - The first line is the topic keyword plus the hook; it is the only line shown before "more".
   - Then the story in 2–3 short lines, the fix as arrows, a question, the send line, the save line, and the series name with its part number.
   - **At most 5 hashtags**, which is Instagram's cap: the topic, the field (`#systemdesign`) and one or two audience tags (`#softwareengineer`, `#backenddevelopment`, `#systemdesigninterview`).
6. **Series.** Use "System design in 30 seconds · Part N" in the caption, with the same chip and cover style, so profile visitors binge. **Exception:** a reel of a named 10-reel series (folders `outage-*`) keeps its own caption line ("Biggest outages ever · Part N/10", already in its POST.md) and does not get the "System design in 30 seconds" line or a number from PUBLISHED.md.
7. **Trial reels.** Once the account has 200 followers (a professional account's threshold), post each reel's alternative hook as a trial reel to non-followers first. Keep the hook that wins on 3-second view rate.
8. **Learn weekly.** Compare hooks, topics and lengths by watch time and sends, and write the lesson into `REEL-BRIEF.md`.

**Posting times** (changed 2026-12-15 after research). A separate scheduled task posts at **12:37, 18:37 and 21:37 IST**.
- Indian-audience studies put the strongest Reels window at 19:00–22:00 IST on weekdays, with midday (11:00–13:00) second. Tuesday to Thursday do best.
- Mosseri says timing matters little next to the content itself. The small gain comes from posting just before the audience is active.
- So the slots are: just before lunch, just before the evening peak, and the post-dinner lean-back.
- After a week of insights, move the slots to the account's own active hours. Edit the posting task's cron.
- The 5-hour factory runs no longer post. They refine and build, and keep their turns short so a posting slot is never delayed.

**Growth tactics** (legitimate only; research of 2026-12-15):
1. **Search-first topics.** Half the reels answer what people actually type, such as "what is a load balancer" or "system design interview question". Put the keyword in the hook, the caption's first line and the alt text.
2. **Interview angle.** India's audience is heavily into interview prep. Hooks like "Asked in a system design interview: …" and topics from the paid syllabus fit both views and the business.
3. **News hooks.** When a big outage is in the news, make a 30-second "why X went down" reel within a day, using the closest syllabus topic. People search for it while it is fresh.
4. **Pinned reels.** Pin the 3 best performers on the profile once insights show them, so profile visitors convert to followers.
5. **A specific follow line.** The end card or caption says "Follow for one system design idea a day", not "follow for more".
6. **Trial reels** from 200 followers: test 2 hooks per reel on non-followers.
7. **Collab posts.** The owner invites Indian tech creators to co-post. A collab reel shows on both accounts. The Graph API supports `collaborators` on a reel container; add it to `publish_instagram.sh` when the owner names one.
8. **Cross-posting.** The same MP4 goes to LinkedIn (once the token is set up) and YouTube Shorts, each with its own caption style.
9. **Seed the first hour honestly.** The owner shares each new reel where Tech Katta's real audience already is (college and developer WhatsApp groups, LinkedIn, X). Real people's sends in the first hour feed the test audience. Never pods or bought engagement.
10. **Profile.** The bio names the promise ("System design in 30 seconds. Free lessons ↓") and links tech.katta.cc. These are owner items.
11. **Hinglish test** (later): one reel with Hinglish narration, compared with the English one by watch time.

Not used yet: comment-to-DM automation (it needs the messaging permission). Comment replies are on (see Every run, item 7).


**Weekly** (Monday 10:07 factory run):
- Send the owner a short growth report: followers, total views, best reel and why, and what changes next week.
- Also tell the owner about profile items only they can change, such as the bio, a profile photo and Highlights.
