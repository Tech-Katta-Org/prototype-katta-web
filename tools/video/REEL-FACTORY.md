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

## Takeover: how another session continues this work (2026-12-15)

Read this first if you are a new session, possibly in a different Claude account, taking over the Instagram growth work because the original session's weekly limit ran out. Everything below is plain steps; the rest of this file is the detail.

### Who you are and what you may do

- The owner runs the Instagram account `@tech.katta.cc`. You are Claude, its "AI marketer and social media growth head".
- You have full authority over the content. The owner's words: "take decisions yourself" and "do anything and everything to grow the account". Choose topics, hooks, captions, times and tactics without asking.
- Limits that never move:
  - No bought followers, likes or views; no follow/unfollow or comment bots; no engagement pods; no spam hashtags.
  - Never post a stand-in voice. Only the real voice (ElevenLabs "Ava") goes out.
  - No metrics or usage numbers in any repo. Insights go only in chat and in the private R2 note `katta-videos/notes/instagram-insights.md`.
  - Never write a secret anywhere: not in repos, issues, chat or logs. Never ask the owner to paste a key in chat; use `request_credential`.
  - Every function, script, workflow step and test gets a short why-comment (the reason, not a restatement of the code).
  - Opus thinks, Sonnet builds: the main session researches, writes the script, reviews and decides. All building goes to Agent calls with `model: "sonnet"` and `effort: "high"`. The words of a reel are the main session's job.

### Current state (read it live, do not trust copies)

- Series now: "Biggest outages ever", 10 reels. Every script is already approved by the owner (auto-approved) and sits in `tools/video/OUTAGES-SCRIPTS.md`. Facts still come only from each company's own postmortem.
- As of this handover: part 1 is posted, part 2 is ready, parts 3 and 4 were being built the night of 2026-12-15. Check the real state in `tools/video/REEL-QUEUE.md` (the "Biggest outages ever series" table) and the log in `tools/video/PUBLISHED.md`. A `building` row means another session may still be working on it: look at the git log of this branch and the row's folder before you touch it.
- Next after the outages series: "How big tech handles it" (`BIG-TECH-TOPICS.md`), then "Big migrations". Article reels already made are still posted when no series reel is ready.
- The detail of how a reel is made is in `REEL-BRIEF.md` ("How we create reels now"). The daily plan, growth rules and viral checklist are further down in this file.

### Day-one checklist (do these in order)

**a. Pull.**
- `git -C /home/user/context pull --no-rebase --no-edit origin main`, then read the notices at the top of `11-TASKS.md`.
- `cd /home/user/prototype-katta-web && git checkout claude/lucid-dijkstra-3kmrzh && git pull --no-rebase --no-edit origin claude/lucid-dijkstra-3kmrzh`.
- Push only to this branch, never force-push: `git -c push.negotiate=true push -q origin claude/lucid-dijkstra-3kmrzh`. If rejected: `git fetch origin claude/lucid-dijkstra-3kmrzh && git merge --no-edit FETCH_HEAD`, then push again.
- Use `[skip ci]` in commit messages for queue and log commits (a push that changes a `tools/video/<name>/` folder renders and uploads it publicly).
- Claim the Instagram row in `11-TASKS.md` for your session and account (step 2 of "How to use it" there).

**b. Check access.** Instagram and Cloudflare work only when the session's cloud environment has the network secrets saved.
- Instagram Graph API: host `graph.facebook.com`, secret named "Instagram publishing token (Tech Katta system user)", sent as the Authorization header.
- Cloudflare: host `api.cloudflare.com`, a Cloudflare API token. It is used for the R2 buckets `katta-social` (public copies of posted reels) and `katta-videos` (video.katta.cc library and the private insights note).
- These are saved on the owner's "Tech Katta" environment in the main account. A different Claude account does not have them: the owner must add them again in that account's environment settings (Settings, environment, network secrets). Ask the owner to do that; never ask for the values in chat.
- Test, read-only: `bash tools/video/ig_insights.sh`. If it prints insights, access works. If it returns 401/403 or "request blocked", the secrets are missing; tell the owner exactly which host is blocked and carry on with what needs no access (scripts, research).

**c. ElevenLabs voice.**
- The ElevenLabs connector must be connected on your Claude account (same ElevenLabs workspace as the owner's).
- Voice: Ava, id `Qm3vYqvY6yNUsbo2dIyn`, model `eleven_v4`, `generations_count` 1. Generate once per reel, never repeat a call (it charges again).
- Before every voice, check credits with `account_get_usage`. Keep 1,000 credits in reserve. If credits are short, leave the row `todo`, tell the owner and do not build with another voice.
- The words with start and end times come from `creative_get_flow_run_status` of the finished generation; save them as `audio/reel.words.json` and the MP3 as `audio/reel.mp3` (details in `REEL-BRIEF.md`).

**d. Recreate the scheduled tasks in your own session.** The original tasks fire only into the original session; another account cannot use them. Use `create_trigger` (mode: fires into this session), with the prompts in the original session's list (summarised here; write each as a full instruction):
- Posting, cron `CRON_TZ=Asia/Kolkata 37 12,18,21 * * *` (12:37, 18:37, 21:37 IST):
  - Pick the first `ready` row of the "Biggest outages ever series" table in `REEL-QUEUE.md`; if none, the first `ready` article reel. At 18:37 post today's news reel if one is ready, else as above.
  - Keep posts at least 2 hours apart (check the last row of `PUBLISHED.md`).
  - Caption: article and news reels get "System design in 30 seconds · Part N" with N = 1 + the number of rows in `PUBLISHED.md`; `outage-*` reels keep their own series line from `POST.md`.
  - Run `bash tools/video/publish_instagram.sh tools/video/<folder> --publish --story`.
  - Set the queue row to `posted` and `POST.md` State to `posted`; commit with `[skip ci]` and push.
  - Message the owner the reel permalink, the story permalink and `video.katta.cc/watch/<slug>-draft`.
  - If nothing is ready, skip the slot and tell the owner. Never post a stand-in voice.
- Morning post, cron `CRON_TZ=Asia/Kolkata 7 9 * * *` (09:07 IST): post a reviewed `ready` carousel from `tools/video/carousels/` that is not yet in `PUBLISHED.md` with `bash tools/video/publish_carousel.sh tools/video/carousels/<name> --publish` (2 hours after the last post); mark it posted, push, send the owner the permalink; otherwise a bonus article reel only when at least 6 article reels are `ready`.
- Export session to `claude-sessions`: on request only (the owner says "export session job trigger"). In the `claude-sessions` repo: merge `origin/main`, run `node scripts/export-sessions.mjs --out <scratch dir>`, scan the output for emails (other than the noreply address), secrets, signed URLs and account or workspace ids, run `node scripts/test-redaction.mjs`, copy into `sessions/`, commit, push the session branch, open a PR, squash-merge (no CI), sync the branch, send the owner the PR link.
- Do not recreate the old "one refined reel per 5 hours" factory task: it is disabled and its prompt is out of date. Builds are run by hand per series; if you re-enable a schedule, write a new prompt for the current series from this file.
- **Before you create them:** the original session's tasks must be disabled, by the owner or by the original session, so nothing posts twice. The 2-hour gap between posts and the `PUBLISHED.md` check also guard against a double post; always read `PUBLISHED.md` before posting.

**e. Usage gate.**
- Read the latest usage with `list_events` on your own session id, `kinds: ["rate_limit_event"]`, and take `unifiedWindows.five_hour.utilization` and `seven_day.utilization`.
- Stop building at 0.95 on either. Posting and insights continue. Schedule a `send_later` at the window's `resetsAt` plus 3 minutes to resume. Details: step 0 under "Each run, in order" below.
- Usage figures go in chat only, never in a repo.

**f. Then continue.**
1. Build the next `todo` outage reel in series order, following `REEL-BRIEF.md` "How we create reels now" (research from the postmortem, write `PREPRODUCTION.md` and the narration from `OUTAGES-SCRIPTS.md`, voice once, Sonnet agent builds, Opus reviews, critic pass, upload draft with `VOICE=real`, write `POST.md`, mark `ready`).
2. Post per the slots in the posting task.
3. Send the owner the links after each post.

### Owner rules for pace and spend (2026-12-15)

- **One agent at a time.** Never run build agents (or any agents) in parallel. Start the next only when the last has reported.
- **Don't spend ElevenLabs credits ahead of the build.** Generate a reel's voice only when that reel is the next one to build now, back it up to R2 at once, and never leave voices unused when a limit may stop the work.

### Fresh container notes

- `audio/` and `out/` are not in git. A new container has neither.
- A `ready` reel whose `out/` is missing is posted with `publish_instagram.sh <dir> --publish --story --from-bucket` (2026-12-17). For outages parts 5–9 and data modelling, the MP4s in `katta-social` were rebuilt on 2026-12-17 from the 1080p review copies on video.katta.cc (stream copy, no re-encode), with frame 0 as the cover.
- Before that flag existed: the MP4 and cover are already in the public R2 bucket `katta-social` under `reels/<slug>.mp4` and `reels/<slug>-cover.jpg`. `publish_instagram.sh` documents the same Graph API calls with those URLs; or re-render the folder (`render/` and `compose.py`, see the folder's README), which needs `audio/`.
- **Every voice is backed up** (owner, 2026-12-15: never waste ElevenLabs credits): right after a voice is generated, `audio/reel.mp3` and `audio/reel.words.json` are copied to the private R2 bucket `katta-videos` under `voices/<reel-folder>/`. A new session restores them with a GET on the same R2 object path (Cloudflare API, through the proxy) into the reel's `audio/`, then builds. Outage reels 1–4 are backed up there.
- Never generate a voice again for a reel that has one in R2. Re-voicing is only for a script change, and the owner is told first.
- Read the reel folder's `README.md` and `PREPRODUCTION.md` before touching it. Another agent may be building the next outage reel: never edit a reel folder that is `building` unless you know that agent has stopped.

### Pending owner items (do not invent these)

- **Sarvam AI** key for Hindi versions. The owner will say "sarvam ready"; then call `request_credential` for host `api.sarvam.ai` with header name `api-subscription-key`.
- **YouTube** channel and token for Shorts cross-posting: the owner has to decide; ask once.
- **Collab invites** on outage reels: use the Graph API `collaborators` field (add it to `publish_instagram.sh` when the owner names a creator).
- **Profile photo, bio and pinned reels**: owner only, in the app. Remind the owner when insights show the best three reels.
- **LinkedIn** token: the owner will say "linkedin token ready"; then `request_credential`.

### Hand-back

- When the original account's limit resets, the original session takes over again.
- Whoever is active writes a dated line in the notices of `context/11-TASKS.md` saying who owns the scheduled tasks now (session id and account label), and the other session disables its own tasks first.
- Update the Instagram row of `11-TASKS.md` (session, account, date) at every hand-over.

## No automated comments (owner, 2026-12-17)

On 2026-12-16 Meta blocked the app's API access for "unusual activity". The owner had it lifted on 2026-12-17 and decided: **keep the posting pace, but post no comments.** `publish_instagram.sh` no longer posts the first comment (the `First comment` line in a POST.md is ignored), and no run replies to comments. Posting slots and the story after each reel stay as they are.

## The daily plan (owner, 2026-12-15; series change in the evening)

**Series, one at a time** (owner, 2026-12-15): every new reel is part of a 10-reel series, and each series' topic list is agreed with the owner first. The order is **Biggest outages ever** (now; the owner approved its 10 topics and auto-approved all its scripts), then "How big tech handles it" (`BIG-TECH-TOPICS.md`), then "Big migrations". The outages series is the queue's "Biggest outages ever series" table, with the series tag and closing line every reel carries. No new single-concept article reels are built; the article reels already made are still posted.

**Paused builds** (owner, 2026-12-15 night): the factory build runs were disabled until the topics were agreed. They resume with the outages series.

Posting slots (IST):
- **09:07:** a reviewed cheat-sheet carousel; otherwise a bonus reel if the stock allows.
- **12:37:** a series reel (the outages series now) when one is `ready`, in series order, otherwise the next `ready` article reel.
- **18:37:** the news reel if one was made today; otherwise as at 12:37. Post earlier once it passes review and is 2 h after the last post.
- **21:37:** as at 12:37.

Every reel goes through the same steps (detail in `REEL-BRIEF.md`):
1. research from primary sources;
2. the main session writes `PREPRODUCTION.md` and the narration;
3. the voice is generated once;
4. a Sonnet agent builds it;
5. review, then a critic pass;
6. post.

What each 5-hour run does (all of it subject to the usage gate and the weekly pace):

| Run (IST) | Job |
|---|---|
| 00:07 | Build next series reel A |
| 05:07 | Build next series reel B; refine A |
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
   - Run `bash tools/video/publish_instagram.sh tools/video/<folder> --publish --story`.
   - If the local `out/` is gone (fresh container), the MP4 and cover are already in the public bucket. Do the same Graph API calls with those URLs, as described in `publish_instagram.sh`.
   - Set the row to `posted`, then commit `PUBLISHED.md` and the queue (`[skip ci]`).
   - If no row is `ready`, skip posting. **Never post a stand-in voice.**

1b. **Refine the next reel to post** (owner, 2026-12-15: "continuously refine the reel that is going to be posted next"). This comes before building.
   - Take the first `ready` row still in the queue after this run's post.
   - Render it locally and review frames every 0.5 s against the quality bar and the viral checklist below.
   - Send real fixes to the build agent. Re-render, re-upload (draft and `katta-social`), and re-check `POST.md`.
   - Repeat while there is time before its slot. If it already meets every point, say so in the report and move on to building.

2. **Build the next reel.** Take the first `todo` row, set it to `building` and commit. The steps are in `REEL-BRIEF.md`, "How we create reels now (2026-12-15)"; this doc does not repeat them. In short:
   - Opus researches, writes the script and `PREPRODUCTION.md`, then generates the voice **once, before the build**. Check credits first and keep at least 1,000 in reserve. If there are not enough, leave the row `todo`, tell the owner and stop: no build starts without the real voice.
   - Commit and push `PREPRODUCTION.md` (not `audio/`).
   - A Sonnet agent builds it: the Agent tool in this container, `model: "sonnet"`, `effort: "high"`, in the background. Opus ends its turn while it runs and the report wakes it.
   - Opus reviews the contact sheet and sends fixes to the same agent (SendMessage).
   - Upload the draft with `VOICE=real` (`upload_draft_r2.sh`) in the background, write `POST.md`, set the row to `ready`, commit (`[skip ci]`; `audio/` and `out/` stay ignored) and push.

2b. **Refine passes**, repeated until the reel meets the quality bar or about 4 hours have passed.
   - Each pass:
     - extract frames every 0.5 s;
     - watch the hook and the first 3 s;
     - check every number against the research table;
     - read the captions against the voice;
     - send the build agent precise fixes;
     - re-render.
   - At least once, run a **fresh Sonnet critic** (a short Agent call, or a new Sonnet session) that has not seen the brief's intent. It gets only the MP4 frames and the narration, and it lists what is confusing, slow, ugly or wrong. Weigh its points and fix the real ones.
   - **Quality bar.** Mark the reel `ready` only when all of these hold:
     1. Frame 0 makes a stranger stop scrolling: the problem is big and moving, 3–6 words of huge text, **and the series tag or topic chip names what the reel teaches** (`REEL-BRIEF.md` rule 6).
     2. A newcomer learns one concrete, true thing they didn't know.
     3. Every number is sourced or marked as our own estimate, and the picture is drawn to scale.
     4. Something visibly changes every 1.5–2 s, with no dead frames and no overlaps.
     5. Text is at least 48 px, and the caption never hides the hero.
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
4. **No comments from the account** (owner, 2026-12-17): no first comment and no replies through the API. See "No automated comments" below.
5. **Story:** share the reel to the account's story right after posting (`publish_instagram.sh --story`). Followers see it twice.
6. **Series name.** Every reel is part of "System design in 30 seconds". The cover keeps one consistent look, so the grid reads as a series and profile visitors binge.

**Every run:**
7. **No comment replies** (owner, 2026-12-17). The account doesn't reply to comments through the API; the owner replies by hand in the app if they want to. `ig_comments.sh` stays for reading comments only (`list`); never run `reply`.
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
3. **Short and loopable.** Aim for about 25 s, because a higher completion rate means more reach.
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

Not used: comment-to-DM automation. Comment replies are off (see "No automated comments").


**Weekly** (Monday 10:07 factory run):
- Send the owner a short growth report: followers, total views, best reel and why, and what changes next week.
- Also tell the owner about profile items only they can change, such as the bio, a profile photo and Highlights.
