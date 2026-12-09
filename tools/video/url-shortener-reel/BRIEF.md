# Render brief: Instagram reel "One number, wrong counts" (Design a URL shortener)

Goal: a ~30-second vertical reel (also for YouTube Shorts and LinkedIn) that makes an engineer stop scrolling, learn
why a URL shortener answers with 302 and not 301, and visit tech.katta.cc for the free lesson. It is a **draft with a
stand-in voice**: the real voice replaces the clip later, so every beat must be cued from the words.

Work in `/home/user/prototype-katta-web/tools/video/url-shortener-reel/` (call it REEL). Base it on the worked example
`/home/user/prototype-katta-web/tools/video/networking-reel/` (read its README, BRIEF.md and `render/scenes/reel.js`).
REEL already has the copied render code (engine and common.css set to the mint accent, kit, fonts, prep_data, render,
compose), `scenes.json` (narration, captions, beats) and the stand-in `audio/reel.mp3` + `reel.words.json`.
`render/prep_data.js` has been run (it shows "three oh one" as `301` and "tech dot katta dot cc" as `tech.katta.cc`).
`render/scenes/reel.js` is still networking's: rewrite it for this reel, keeping its structure (constants and the
`COVER` flag; one block per beat, each starting with its cues; the end card last). Do not commit or push; do not touch
git state or any file outside REEL.

The guide is `/home/user/context/08-VIDEOS-AND-REELS.md` sections 3 (colours), 6 (pipeline, engine API), 9 (the reel,
step by step: frame, safe area, captions, end card, cover) and 11 (checks). Follow it.

Outputs:
- `REEL/out/url-shortener-reel.mp4`: 1080×1920, 30 fps, H.264 High yuv420p, AAC 48 kHz 192k, `+faststart`, about
  −14 LUFS, true peak ≤ −1 dBTP (compose.py does this).
- `REEL/out/cover.png` (`render.js --cover`), checked in the profile grid's crop (`crop=1080:1350:0:285`).
- `REEL/out/contact-sheet.png`.

## Inputs
- Voice (stand-in, final words): **never call any ElevenLabs tool; never run `standin_voice.py`.**
  > One number is making your click counts wrong. Priya taps an Uber Eats promo link. Then, she taps it again. With a three
  > oh one, her browser remembers the answer. The second tap goes straight to the page, and Uber Eats never sees it. One
  > click counted, not two. The fix? Send a three oh two, so every tap comes back, and let a cache carry the load. In a
  > system design interview, choose three oh two, and say why. Learn it free, at tech dot katta dot cc.
- `REEL/scenes.json` `beats`: the plan, one visual per sentence (the `at` times are the stand-in's; cue from words).
- Optional figure: `/home/user/prototype-katta-web/frontend/site3d-figs/interview-questions--url-shortener.json`
  `us-301-302`. In 9:16 it would be small: prefer your own vertical graphics.

## Beats
1. Hook, frame 1, no fade: "One number / is making your / click counts wrong." (~108 px, white, "click counts" in mint),
   slow scale 1.04→1, pulsing mint glow, a small click counter below flickering 2→1. No captions during the hook
   (set `S.capFrom` to just after "wrong.").
2. "Priya taps an Uber Eats promo link. Then, she taps it again.": phone mock-up (Uber Eats email "$5 off pizza Friday",
   button with `zot.to/pizza-friday`), sky "New York" pill, a tap ripple on each "taps".
3. "With a three oh one, her browser remembers the answer.": big `301` (≈190 px mono) + "Moved Permanently"; a
   "remembered" chip on the phone (`zot.to/pizza-friday → ubereats.example`).
4. "The second tap goes straight to the page, and Uber Eats never sees it.": a vertical path Phone → zot.to → ubereats.example;
   tap 1 passes through zot.to (+1), tap 2 curves around it straight to ubereats.example; zot.to dims, "never sees it" in red.
5. "One click counted, not two.": "clicks counted" 1 in alert red, "2 taps" beside it.
6. "The fix? Send a three oh two, …": big `302` in mint + "Found"; both taps now pass zot.to; counter flips to 2 with ✓
   in OK green; on "cache", a "cache · about 1 ms" chip lights beside zot.to.
7. "In a system design interview, choose three oh two, and say why.": the "IN THE INTERVIEW" card (as networking),
   "Choose 302, and say why." lit word by word; chips "counts", "expiry", "control" light in turn.
8. "Learn it free, at tech dot katta dot cc.": end card: wordmark, `tech.katta.cc` very large (fitted to 940 px), each
   part lighting as spoken, "FREE LESSON" / "Design a URL shortener", mint "link in bio" pill; held 1.6 s; last frame
   not black.

## Look and layout (strict)
- Dark theme, mint accent (`#3DDC97`, edge `#B4F3D6`); red `#FF8A8A` only for the cost (lost click), green `#75D079`
  only for the fix; sky `#3DB5FF` for the phone. One accent per frame. **Never marigold or yellow-gold.** No music, no
  stock, no sound effects. The Tech Katta wordmark gradient is lilac→sky (as networking).
- All text and key graphics inside x 60–1020, y 250–1480; text ≥ 40 px (most 44–64, big numbers 150–190). Captions:
  the pill at y ≈ 1380 (engine).
- Something moves at all times; one main graphic at a time; nothing travels over text. Cues only from words. No
  randomness at seek time (the video is rendered in parallel segments).
- Facts match the article: Priya in New York, `zot.to/pizza-friday`, ubereats.example, 301 vs 302. No assistant or model
  names, no other learning sites' names.

## Verify (required)
1. `NODE_PATH=$(npm root -g) node render/render.js --png <one time per beat>`; look at every PNG; fix.
2. `node render/render.js --audit`: fix every text outside the safe area or under 40 px (transition frames: check by eye).
3. `node render/render.js --video --jobs 2` (another render runs on this machine), `--cover`, then
   `python3 render/compose.py`. ffprobe, loudness, the contact sheet, the cover crop; look at them. Fix and re-render.
4. Update `REEL/README.md` for this reel (title, length, file names, rebuild steps).

Report back briefly: output paths, duration, loudness and true peak, what you looked at, anything unsure.
