# Reel guide and build brief

This is the one craft guide for Tech Katta reels, and the brief every build agent gets. It says how reels are made now,
what a good reel is, and exactly how an agent builds one.

**Source of truth for one reel: `tools/video/<SLUG>/PREPRODUCTION.md`** (written by the main session: sources, narration,
scene table, colours, POST.md text). Build exactly what it says. Where it and this guide differ, it wins. Never edit it.
The schedule, slots, usage gate and growth plan are in `REEL-FACTORY.md`.

## How we create reels now (2026-12-15)

1. **Topic.**
   - A series of 10 reels, one series at a time. Now: **Biggest outages ever**. Next: "How big tech handles it", then "Big migrations".
   - The owner agrees the topic list. The owner auto-approved all the outages scripts on 2026-12-15.
2. **Research** (Opus main session).
   - Primary sources only: the company's own postmortem, RCA, engineering blog or official statement.
   - Press-only details stay out of the voice. They may appear in the caption, marked as reported.
   - Every number is checked against the source.
3. **Script** (Opus).
   - About 60 words (about 25 s).
   - Structure: hook with the biggest number in second 1, the date, the cause in one line, how it spread, the fix, "The lesson? ...", then the series closing line: "That's part N of the biggest outages ever. Follow for part N+1."
   - All scripts of a series live in the series scripts file (`OUTAGES-SCRIPTS.md`).
4. **Voice** (Opus), **before the build**.
   - ElevenLabs voice "Ava", voice id `Qm3vYqvY6yNUsbo2dIyn`, model `eleven_v4`, `generations_count` 1. Generate **once**, never repeat.
   - Check credits first with `account_get_usage`. Keep at least 1,000 in reserve.
   - Cost scales with length: about 450 credits at 75 words, 634 at 110 words.
   - The finished generation's status (`creative_get_flow_run_status`) already holds per-word start and end times. Save them as `audio/reel.words.json` (a list of `{text, start, end}`). Download the mp3 to `audio/reel.mp3` with curl.
   - No transcription step is needed. Never run `prep_words.js` over provider words.
   - Back up both files at once to the private R2 bucket `katta-videos` under `voices/<reel-folder>/` (owner, 2026-12-15: never waste credits). Generate a voice only for the reel being built next.
5. **`PREPRODUCTION.md`** (Opus).
   - Sources table, narration, scene table cued to words, colours, and the POST.md text (caption, 5 hashtags at most, first comment with sources).
   - For a series: a series tag on screen all reel ("BIGGEST OUTAGES EVER · N/10", it replaces the topic chip). The end card has the series title, "Part N/10", a "Next: ..." teaser, a Follow prompt and a small copy of the frame-0 hero, so the loop matches.
6. **Build** (Sonnet 5.5 at high effort).
   - Start it with the Agent tool in this same container, `model: "sonnet"`, `effort: "high"`, run in the background.
   - **One agent at a time, never in parallel** (owner, 2026-12-15). One agent may build two reels of a series in a row and reuse the shared components (`outage.js`).
   - Scaffold from the newest finished reel of the same series (now `outage-01-crowdstrike-reel`). News reels scaffold from `news-2026-12-15-azure-dns-reel`.
   - Pipeline: see "Build brief for the agent" below.
7. **Review** (Opus).
   - Look at the contact sheet(s). Send precise fixes back to the same agent (SendMessage).
   - Typical fixes found on 2026-12-15: labels overflowing their tiles, lines crossing labels, art bunched in the top half leaving the lower third empty, end card not matching frame 0.
   - Then a fresh Sonnet critic pass that sees only the frames and the narration. It may be skipped when the weekly Claude limit is tight; say so in the report.
8. **Draft upload.**
   - `VOICE=real bash tools/video/upload_draft_r2.sh tools/video/<dir> <dir>-draft "<hook>"`
   - It takes over 2 minutes for two reels, so run it in the background.
   - Review copy: `video.katta.cc/watch/<dir>-draft`.
9. **Ready and post.**
   - Set POST.md to "State: ready" and the queue row to `ready`.
   - The posting scheduled task publishes with `bash tools/video/publish_instagram.sh tools/video/<folder> --publish --story` at 12:37 and 21:37 IST (series first, in order), 18:37 news, 09:07 carousel.
   - Then: queue row `posted`, a `PUBLISHED.md` row, commit `[skip ci]`, push, and send the owner the links.
10. **Budgets.**
    - A reel costs about 5% of the weekly Claude window. Stop building at 95% of either window.
    - ElevenLabs credits are the other limit.

## What the research says (2026-12-15)

Most sources below are marketing blogs, not studies. Treat them as practitioner consensus, not proof.

- **What Instagram ranks.**
  - Head of Instagram Adam Mosseri has named watch time, likes and sends (DM shares) as the most important signals. Likes matter a bit more for reach to followers, sends more for reach to non-followers ([Buffer](https://buffer.com/resources/instagram-algorithms/)).
  - Order for Reels: watch time and completion, then sends per reach, then likes per reach ([SocialPilot](https://www.socialpilot.co/blog/instagram-reels-algorithm)).
  - Non-followers who watch through, replay or share by DM expand a reel's distribution ([ContentStudio](https://contentstudio.io/blog/instagram-algorithm)).
  - Shares grew in importance in 2026 ([Fanpage Karma](https://www.fanpagekarma.com/insights/the-instagram-algorithm-2026-how-to-adapt-your-strategy/)).
- **Length.** There is no single best length.
  - Socialinsider found reach peaks at 30-60 s and engagement at 45-60 s ([Socialinsider](https://www.socialinsider.io/blog/instagram-reels-length/)).
  - Shorter clips complete more often (one source: about 72% completion at 15 s or less against about 46% for longer).
  - Our rule: about 25 s, structured so it is finished and replayed. We test our own lengths.
- **Hooks.**
  - The practitioner consensus (not controlled research) is to reach the point within 3 s and deliver the promise by 5 s ([CapCut](https://www.capcut.com/create/short-form-video-hooks), [Entrepreneur](https://www.entrepreneur.com/science-technology/how-these-smart-hook-strategies-can-improve-your-video/502929)).
  - A 2026 NC State study (68 students) found short-form educational video raised engagement and satisfaction, with no significant difference in retention ([INTED2026](https://library.iated.org/view/MCKEOWN2026DES)).
- **Our own account.** The reel with the strongest, most concrete hook held viewers longest. Shares were weak.
- **What we do about it.**
  - Design for sends: a line a developer would forward to a friend, such as "this is why X went down".
  - Design for completion and replay: short, and the end card loops into frame 0, with no dead end.
  - Put the payoff in second 1.
  - The series line plus "Follow for part N+1" drives follows.
  - No first comment: the account posts no comments (owner, 2026-12-17). Put the question in the caption.

## What a good reel is: the rules

Every rule applies to every reel. Where an older rule differed, the newest one is written here.

**Format and length**

1. 1080x1920, 30 fps, about 25 s and one idea (about 60 words). Never a static slide.
2. Every visual change is cued to a spoken word (`S.cue`), never a fixed time. A new voice take then re-times the reel.
3. Something visibly changes every 1-2 s: a cut, a zoom, a number jumping, a shake, a new big word. No dead frames (`--lint` shows an EMPTY line).

**Frame 0 and the first seconds**

4. Viewers decide in the first second. Frame 0 already shows the problem, big and moving, plus 3-6 words of huge text (110-140 px). No dim diagram, no logo first, no slow fade-in, no caption pill during the hook.
5. Frame 0 is the cover, so it already shows the hook's number in its final value.
6. The viewer knows the topic from frame 0.
   - **Series reel:** the series tag ("BIGGEST OUTAGES EVER · N/10") stays on screen all reel, top-left under the safe zone. It replaces the topic chip.
   - **Other reels:** a topic chip names the syllabus topic in plain words (`CACHING`, `SHARDING`, `TIMEOUTS & RETRIES`). Lilac `#E8D2FF` letter-spaced caps on the indigo card, at least 64 px, directly above the hook, below y 250, visible in frame 0 and held at least 2.5 s. Then it docks as a small label (at least 48 px, top-left) for the rest of the reel.
7. The payoff, the surprising number or claim, is spoken and shown in the first second. Context comes after.

**Pictures**

8. Few, big elements: one hero object, centred, at least 600 px wide when it is the subject. Never a half-cut hero at a frame edge except during a pan.
9. Show real detail, not decorative boxes: actual fields, values, numbers. Each spoken fact gets its own visible label. One fact at a time, full width. Tables and multi-row cards are banned.
10. Stakes the viewer can feel: money, a crash, a bill, a wait. Coral for the pain, white or lilac for the fix, high contrast.
11. Numbers and drawings are true to scale: every bar, gauge and count is drawn against its limit line. A big number lands at 200 px or more, and counters finish on their spoken word.
12. Kinetic text: each beat's key 2-4 words appear huge in the middle, then leave in 4 frames or fewer. The kinetic word is the beat's key word (the stake), not a random noun from the line.
13. Never let two texts overlap. Check every kinetic word against what is under it.
14. Clear any cross or arrow once its moment is over.
15. A dramatic word must still be true. If narration says "idle" and the picture shows 45-75% load, the word is wrong. If a number on screen would contradict a word, flag it in the report instead of bending the picture.

**Layout and safe areas**

16. All text is at least 48 px, inside x 60-1020 and y 250-1480.
17. Nothing (text or art) in the right 150 px (x > 930) or the bottom 350 px (y > 1570). All art ends at least 24 px above the caption pill (the pill sits at the bottom, text about 64 px).
18. The caption pill never hides the hero's key part. It is hidden during the hook and the end card.
19. Use the whole height. Art must not bunch in the top half and leave the lower third empty. Labels must fit inside their tiles. Lines must not cross labels.

**Ending**

20. Payoff line big at the end ("The lesson? ..."), then a save or follow prompt, then the end card.
21. The end card matches frame 0 (a small copy of the hero) so the loop is clean.
22. A send line fits where it is true ("Send this to a teammate who..."). Shares and sends are what push reach.

**Colours** (owner, 2026-12-14: the globe palette only; no mint green, no pastel part colours)

23. Background `#121218`, cards `#1C1B24`. Every box, bar, database, server, phone body and shape: periwinkle `#7E86B8` fill on deep indigo `#2C3355` to `#181B2C`; its labels `#D9D5E6`; light lilac `#E8D2FF` only for a small accent. Coral `#FF6B4A` only for the moving request or the problem. White for the answer and the good state. Grey `#ABA6BC` for waiting or dimmed. No green, mint, peach, yellow or red. A failure is a snapped line plus a white cross.
24. Outage reels: coral is failure (the crash, the empty slot, the bad file). Lilac and periwinkle are healthy and the fix. A muted crash blue `#1F5FBF` is used only for crashed screens, with no brand logos.

**Facts and tone**

25. Every fact is in the PREPRODUCTION sources table. Claim nothing beyond it. Never mock the company or the engineers.
26. No interview talk, no "free" or "paid" labels, no other sites' names (unless a primary source names them).
27. US dollars.

**Code**

28. Every function, constant, schema and test you add gets a short why-comment: the decision or risk behind it, not a restatement of the code (CLAUDE.md rule 9).

## Build brief for the agent

You get a reel folder name `<SLUG>`, its `PREPRODUCTION.md` and its real voice in `audio/` (`reel.mp3`, `reel.words.json`). Repo: `/home/user/prototype-katta-web`, branch `claude/lucid-dijkstra-3kmrzh` (already checked out).

1. **Scaffold.** Copy the newest finished reel of the same series (now `outage-01-crowdstrike-reel`; news reels: `news-2026-12-15-azure-dns-reel`) to `tools/video/<SLUG>/`. Skip `out/` and keep the given `audio/`. Reuse the shared components (`render/scenes/outage.js`, `engine.js`, `kit.js`, `common.css`, fonts, `compose.py`). Rewrite `scenes.json` (title, narration, caption chunks) and `render/scenes/reel.js`. Read the scaffold's README and `reel.js` first; don't read other big docs.
2. **Narration is fixed.** `scenes.json` narration must be word for word the voice's words. `prep_data.js` stops if it is not. Never regenerate audio and never run `prep_words.js` over provider words.
3. **Build** from the reel folder, with `export NODE_PATH=$(npm root -g)`:
   - `node render/prep_data.js`
   - `node render/render.js --lint` (no EMPTY moments)
   - `node render/render.js --audit` (must be clean)
   - `node render/render.js --video`
   - `node render/render.js --cover` (this is frame 0)
   - `python3 render/compose.py` (normalises the voice to -14 LUFS)
   - Check single moments with `node render/render.js --png t1,t2`.
4. **Look at your own work.** Extract review stills (for example every 0.5 s plus frame 0, each beat and the end card) and a contact sheet at `out/review/sheet.png`. Fix anything ugly, overlapping, off-time or unreadable, then re-render.
5. **Write** `README.md` (what it is, rebuild commands, as in the scaffold) and `POST.md` (caption of 2-3 short lines, at most 5 hashtags, alt text, a pinned first comment with sources that asks a question). Use the POST text from `PREPRODUCTION.md`.
6. **Commit and push** to the session branch: code and docs only. Never commit `audio/` or `out/`.
7. **Report** in under 15 lines: length in seconds, audit result, loudness, anything you couldn't fix. Don't paste images.

## Article reels

- Reels about a syllabus article use a topic chip (rule 6) and a vivid imagined example system.
- Numbers for imagined examples are marked "our own estimates" on screen, small, whenever such numbers appear. They are not shown for protocol facts.

## News reels

- Facts only from primary sources (status page, postmortem, engineering blog). Say "the company says...".
- The hook names the company and the event. The topic chip names the concept.
- Scaffold from `news-2026-12-15-azure-dns-reel`.
