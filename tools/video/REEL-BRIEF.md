# Brief: build one Instagram reel (stand-in voice draft)

**Source of truth: tools/video/<SLUG>/PREPRODUCTION.md** (written by the main session: research, narration, voice
script, scene table, colour scheme). Build exactly what it says; where it and this brief differ, it wins. Never edit it.

Repo: /home/user/prototype-katta-web (branch already checked out; do NOT commit, push, or touch git).
Template: tools/video/request-travels-reel/ (a finished 30 s reel: question hook, ONE central picture that stays on
screen the whole reel and changes with the story (there: a globe), big counting numbers above it, a caption pill below
it, end card). Copy the whole folder to tools/video/<SLUG>/ (skip out/ and audio/), then make it tell YOUR script
(given in your prompt) with YOUR central picture. Keep engine.js, kit.js, common.css, fonts, compose.py and render.js
logic; rewrite scenes.json (title, narration, captions, beats) and render/scenes/reel.js; adjust prep_data.js number
display groups if your narration has spoken numbers (e.g. "thirty thousand" shown as 30,000); rename output files to
<SLUG>.mp4. Read the template's README.md and reel.js first; don't read other big docs.

Steps (from tools/video/<SLUG>/, export NODE_PATH=$(npm root -g)):
1. ../.venv/bin/python ../standin_voice.py . --id reel   (stand-in voice; never commit audio, never call ElevenLabs)
2. node render/prep_data.js ; node render/render.js --audit (must be clean) ; --png samples to check moments
3. node render/render.js --video ; node render/render.js --cover ; python3 render/compose.py
4. Look at out/contact-sheet.png and the cover yourself; fix anything ugly, overlapping, off-time or unreadable; redo 3.

Rules:
- 1080x1920, 30 fps, 40-50 s (the owner wants more substance per reel). Teach with real detail on screen: actual
  header fields, values, numbers, not decorative boxes; each spoken fact gets its own visible label. 1080x1920, 30 fps. Hook text on frame 1 (about 100 px), no caption pill during the hook. Text >= 40 px inside
  x 60-1020, y 250-1480. Every visual change is cued to a spoken word (S.cue), never a fixed time.
- Uber Eats here is an imagined example: show "Our own estimates, not Uber's." small on screen only when Uber Eats traffic numbers appear (not for protocol facts).
  Sofia is the customer in New York. US dollars. No interview talk, no "free"/"paid" labels, no other sites' names.
- Colours: the GLOBE palette only (owner, 2026-12-14: no mint green, no pastel part colours). Background #121218,
  cards #1C1B24. Every box, bar, database, server, phone body and shape: periwinkle #7E86B8 fill on deep indigo
  #2C3355 -> #181B2C (the globe's land and sea); its labels #D9D5E6; light lilac #E8D2FF only for a small accent.
  Coral #FF6B4A only for the moving request / the problem; white for the answer and the good state; grey #ABA6BC
  for waiting or dimmed. NO green, mint, peach, yellow or red. A failure is a snapped line plus a white cross.
- End card: "tech.katta.cc", the topic line given in your prompt, "link in bio".
- Every function / constant you add gets a short why-comment (the reason, not a restatement).
- Write README.md for the folder (what it is, rebuild commands, like the template's) and POST.md (Instagram caption of
  2-3 short lines ending "Full lesson: link in bio", 5 hashtags, alt text, a pinned first comment).

Report back in under 15 lines: length in seconds, audit result, loudness, anything you couldn't fix. Don't paste images.

## Attention rules (owner, 2026-12-14: v2 reels were informative but not scroll-stopping) — these override older lines
- 25-35 s. Viewers decide in the first second: frame 1 must already show the PROBLEM, big and moving (e.g. a phone buzzing
  with two charges), plus 3-6 words of huge text (110-140 px). No dim diagram, no logo-first, no slow fade-in.
- Something visibly changes every 1.5-2 s: a cut, a zoom, a number jumping, a shake, a new big word. Never a static slide.
- Few, big elements: one hero object filling most of the frame (the phone, the server, the bill). Minimal labels, each
  at least 56 px. Tables and multi-row cards are banned; one fact at a time, full width.
- Kinetic text: each beat's key 2-4 words appear huge in the middle, then shrink away. The caption pill stays (64 px).
- Stakes the viewer feels: money, a crash, a bill, a wait. Coral for the pain, white for the fix, high contrast.
- Payoff line big at the end, then a save prompt ("Save this before you build checkout."), then the end card.
- Lessons from the idempotency v3 review: never let two texts overlap (check every kinetic word against what is under
  it); never show a half-cut hero at a frame edge except during a pan; the hero is centred and about 600 px wide when it
  is the subject; clear any cross or arrow once its moment is over.
- Lessons from the retries v3 review: frame 0 must already show the hook's number in its final value (the cover is
  frame 0); the kinetic word must be the beat's key word (the stake), not a random noun from the line; big numbers land
  at 200 px or more; while a hero is up, the caption pill must not cover its key part.
- Lessons from the sharding v3 review: every bar, gauge and count is drawn to scale against its limit line; a dramatic
  word must still be true (the narration said "idle" for shards at 45-75% load: wrong). If a number on screen would
  contradict a word, flag it in the report instead of bending the picture.

## Lesson (d), owner 2026-12-15: say the topic at the start

- From frame 0, the viewer must know what the reel teaches. Show a **topic chip** naming the syllabus topic in plain words, e.g. `CACHING`, `SHARDING`, `IDEMPOTENCY`, `TIMEOUTS & RETRIES`, `OSI MODEL`.
- **Look:** lilac `#E8D2FF` text on the indigo card, at least 64 px, letter-spaced caps.
- **Position:** directly above the hook text, below the top safe zone (y ≥ 250 px).
- **Timing:** visible in frame 0 and in the cover frame, held for at least 2.5 s. Then it docks as a small label (at least 40 px, top-left, under the safe zone) for the rest of the reel, so a viewer who joins late still knows the topic.
- **No overlaps:** re-lay out the hook so the chip doesn't collide with anything.
