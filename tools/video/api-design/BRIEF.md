# Render brief: narrated video "API design: the contract every app depends on" (concepts/api-design)

Goal: a 1920×1080 narrated video of the whole article, about 9 to 10 minutes in 11 chapters, that teaches how to
design and defend an API in a system design interview, told through Priya's Uber Eats order 9101. Work in
`/home/user/prototype-katta-web/tools/video/api-design` (call it HERE). It is a copy of
`/home/user/prototype-katta-web/tools/video/networking-essentials` (read its `render/` code and scenes, and copy their
patterns). Keep HERE self-contained with the same layout. Do not commit, push or touch any git work. Renders run with
`--jobs 2` (the machine's 4 CPUs are shared with another render).

Outputs:
- `HERE/out/api-design.mp4`: 1920×1080, 30 fps, H.264 yuv420p (CRF 17), AAC 48 kHz 192k, `+faststart`, −16 LUFS,
  true peak ≤ −1.5 dBTP. Also `HERE/out/api-design.srt` and `HERE/out/contact-sheet.png`.
- A copy for the owner: `/home/user/videos/api-design/api-design-DRAFT-standin-voice.mp4` (and the .srt and contact
  sheet next to it).

## Inputs
- Voice: `HERE/audio/<id>.mp3` and `.words.json`, one per chapter. **These are the stand-in voice** (local Kokoro,
  `audio/STANDIN.txt`); the ElevenLabs clips replace them tomorrow with the same narration, so every visual must be
  cued from a phrase (`S.cue('…')`, `S.endOf('…')`), never a bare number of seconds. **Never call any ElevenLabs
  tool.**
- The narration and the plan for each chapter: `HERE/scenes.json` (`narration`, and `visuals` in order). The
  visuals list is the beat list; follow it.
- Figures: `node render/build_figs.mjs` draws the article's figures into `render/src/figs.json` (ids ad-choose,
  ad-retry-methods, ad-parts, ad-nplus-one, ad-rpc, ad-evolve, ad-errors, ad-jwt, ad-authz, api-pages, nw-idem,
  nw-overfetch, rate-limit). The article is paid, so these are never built for the public 3D site. A figure scaled to
  1560 px puts its 10 px labels at about 24 px, under the 28 px minimum: prefer drawing the panels in scene code, and
  use a figure only where its smallest text is ≥ 28 px on screen.

## Chapters (cue every beat from the word timestamps)
| id | heading | beats (see scenes.json visuals) |
|---|---|---|
| s00-open | The contract every app depends on (Intro) | Priya's phone, the order ($24.90), the request stopping at the API wall in front of a dimmed backend; title |
| s01-contract | 1. The contract comes first | contract card; four callers; endpoint list typed in; token and Idempotency-Key lines; tip |
| s02-style | 2. Choosing a style by who is calling | "Who is calling?"; caller → style rows (REST, GraphQL, gRPC, then push); one system using all; tip |
| s03-rest | 3. REST endpoints | nouns → URLs; /placeOrder struck; path vs query; methods sent twice (POST, PATCH-add red); tip |
| s04-request | 4. One request, piece by piece | POST /v1/orders parts; 201 + Location + 2490 cents; status ladder; problem details and the code; tip |
| s05-patterns | 5. Everyday API patterns | offset vs cursor; idempotency key retry (charged once); If-Match and 412; tip |
| s06-change | 6. Changing an API without breaking apps | app versions; add vs rename; region-by-region rollout; /v1 and /v2 with Sunset; tip |
| s07-graphql | 7. GraphQL: one query per screen | 4 chained REST calls (~240 ms on 4G); one query and its answer; tablet's query; N+1 51 → 2; tip |
| s08-grpc | 8. gRPC between your own services | action vs resource; stubs and a 6-byte message (08 8D 47 10 BA 13); proto fields; 800 ms deadline; tip |
| s09-security | 9. Who is calling, and may they? | two questions; partner key; London → Frankfurt token check (80 ms saved); ownership 200/403; rate limits 429; tip |
| s10-recap | Recap | checklist line by line; end card "Read the full article" + tech.katta.cc + wordmark |

Every numbered chapter ends with `S.dimMain(tipAt)` and `S.tip(tipAt, '<rule>')`, where `tipAt = C('In the interview')`.

## Look and layout (strict)
- tech.katta.cc's dark theme from `render/common.css`: page `#121218`, cards `#1C1B24`, text `#FFFFFF` / `#D9D5E6` /
  `#ABA6BC`. The one accent is the Concepts lilac (`--acc` `#C98BFF`, `--acc-edge` `#E8D2FF`). Red `#FF8A8A` only for
  a cost or failure, green `#75D079` only for the fix, sky `#3DB5FF` for the user's device. **Never marigold** or any
  yellow-gold (#FFC233, #F2AC00, #D79A00, #E9B949, #FFD866, #FFE08A).
- Fonts: Instrument Sans (600 for headings) and Geist Mono (labels, code, numbers).
- Keep content between y 120 and 930 and x ≥ 100 from the sides (chapter label top-left, caption pill at the
  bottom). Text at least 28 px, most 34 px or more, headings 64–104 px.
- One main panel at a time (`S.rv(el, tin, {out})`, `S.sequence()` handles exits); something moves at all times;
  nothing moves over text. No music, no stock footage, no sound effects. No CSS transitions or animations; everything
  comes from `seek(t)`.
- Facts must match the article exactly: Priya (New York, user 77), Leo (rider), Sofia (owner of Casa Verde,
  restaurant 42), order 9101, $24.90 = 2490 cents, regions Virginia, Frankfurt and Mumbai, about 60 ms a round trip on
  4G, about 80 ms across the Atlantic, IP addresses only from 192.0.2.0/24, 198.51.100.0/24 and 203.0.113.0/24.
- No model names, no other learning sites' names.

## Verify (required)
1. For each chapter: `node render/render.js <id> --png …` at every beat, and look at the PNGs; `node render/lint.js
   <id>` (no EMPTY stretch over ~2 s, no MULTI except deliberate).
2. `node render/render.js --all --jobs 2`, then `python3 render/compose.py` only if no chapter failed.
3. ffprobe (H.264, yuv420p, 30 fps, 1920×1080, AAC 48 kHz), duration equals `timeline.json` `totalSec`, loudness
   about −16 LUFS, true peak under −1 dBTP.
4. The contact sheet, every tile, and full-size frames at each chapter's main beats.

Report back briefly: output paths, duration, what you checked, anything unsure.
