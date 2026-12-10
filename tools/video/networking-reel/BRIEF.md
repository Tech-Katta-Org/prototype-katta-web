# Render brief: Instagram reel "Four round trips" (Networking for system design)

Goal: a ~32-second vertical reel for Instagram (also usable on YouTube Shorts) that makes an engineer stop scrolling,
learn one real idea, and visit tech.katta.cc. Work in `/home/user/prototype-katta-web/tools/video/networking-reel/`
(call it REEL). Base it on the long video's pipeline in `/home/user/prototype-katta-web/tools/video/networking-essentials/`
(read its README and render/ code; copy and adapt engine.js, kit.js, common.css, fonts/, render.js, compose.py). Keep
REEL self-contained with the same layout (scenes.json, audio/, render/, README.md, .gitignore for out/ and generated
files). Do not commit or push; I will.

Outputs:
- `REEL/out/networking-reel.mp4`: 1080×1920, 30 fps, H.264 yuv420p (High profile, CRF ~18), AAC 48 kHz 192k,
  `+faststart`, loudness about −14 LUFS (Instagram level), true peak ≤ −1 dBTP.
- `REEL/out/cover.png`: 1080×1920 cover frame (the hook text big, readable in the profile grid's centre 1080×1350 crop).
- `REEL/out/contact-sheet.png`: a frame every 2 s.

## Inputs

- Voice: `REEL/audio/reel.mp3` and `REEL/audio/reel.words.json` (word start/end in seconds). Same voice as the long
  video ("Ava"). The narration (final, ~31 s):

  > Your app is slow before your server even starts. Priya taps Track. Before her request arrives, her phone pays for
  > four round trips. DNS, to find the server. TCP, to connect. TLS, to agree on keys. Then, the request. On 4G, that's
  > a quarter of a second, gone. The fix? Keep the connection open, so every next request costs one round trip. In a
  > system design interview, count round trips first. Learn it free, at tech dot katta dot cc.

  **Never call any ElevenLabs generating tool** (no credits left).
- Figures (optional): `/home/user/prototype-katta-web/frontend/site3d-figs/concepts--networking-essentials.json`
  (e.g. `nw-keepalive` "THREE REQUESTS, COUNTED IN ROUND TRIPS", `nw-journey`), coloured by CSS variables as in the
  long video. In 9:16 a landscape figure is small, so prefer custom vertical motion graphics; use a figure only if it
  reads well at ≥ 28 px labels.

## Beats (cue every beat from the word timestamps)

1. 0–2.5 s HOOK "Your app is slow before your server even starts.": huge two-line text (≈96–110 px, white, the key
   words "before your server" in the lilac pastel), lands on frame 1 (no fade from black: the first frame must already
   show the hook, it is what people see while scrolling). Subtle motion (scale 1.04 → 1, glow).
2. "Priya taps Track.": a phone mock-up (Uber Eats app, order #9101, "Track order" button gets a tap ripple). Small
   label "New York" on the phone.
3. "four round trips": a vertical swim lane, Phone (top) ↔ Server · Virginia (bottom), or left/right lanes stacked in
   the vertical frame. A big counter "4 round trips".
4. "DNS … TCP … TLS … Then, the request": each word adds one round trip row (arrow out, arrow back) with its label
   and "~60 ms"; a running total ticks 0 → 60 → 120 → 180 → 240 ms in a big mono number.
5. "On 4G, that's a quarter of a second, gone.": the total "240 ms" turns alert red (#FF8A8A), with "before the
   server does any work" under it; the first three rows dim.
6. "The fix? Keep the connection open": the rows collapse; a solid "connection open" pipe between phone and server
   (mint #75D079 accent), then "every next request: 1 round trip · ~60 ms" with three quick request dots travelling.
7. "In a system design interview, count round trips first.": the "IN THE INTERVIEW" tip card (same style as the long
   video: mono label, lilac edge), big text "Count round trips first."
8. "Learn it free, at tech dot katta dot cc.": end card: "tech.katta.cc" very large (white, mono or sans bold), under
   it "Free lesson · Networking for system design" and "link in bio", the Tech Katta wordmark. Hold ≥ 1.5 s after the
   voice ends (total ~33–34 s), then loop-friendly cut (the last frame should not be black).

## Look and layout (strict)

- Same identity as tech.katta.cc and the long video: page #121218, cards #1C1B24, ink #FFFFFF / #D9D5E6 / #ABA6BC,
  accent = the Concepts lilac pastel (from site3d/scripts/palette.js), alert #FF8A8A, ok #75D079. Never marigold or
  orange-yellow brand colour. Site fonts (Instrument Sans, Geist Mono) from the long video's render/fonts.
- Instagram safe area: keep all text and key graphics inside x 60–1020 and y 250–1480. The bottom ~420 px is covered
  by Instagram's caption, buttons and progress bar; the top ~220 px by the account name. Nothing important there.
- Burned-in captions (most people watch muted): 2–4 words at a time, bold sans ~64 px, white with the current word
  highlighted in lilac, on a soft dark pill, centred at y ≈ 1380 (above the bottom UI). Timed from word timestamps.
- Text size: nothing smaller than 40 px; most labels 48 px+. Reels are watched on phones.
- Motion: snappy but smooth (≈ 0.2–0.35 s eases), something moves at all times, cuts on the beat of the words. No
  bouncy or childish motion, no stock footage, no music (we have no licence), no sound effects.
- A tiny progress bar or chapter dots are not needed (Instagram has its own).
- Facts must match the article: four round trips (DNS, TCP, TLS, the request), about 60 ms each on 4G, ~240 ms ≈ a
  quarter of a second; keep-alive → one round trip per new request. Server in Virginia, Priya in New York.
- No model names, no other learning sites' names, nothing copied from them.

## Verify (required)

1. Sample frames at each beat (PNG), look at them: safe area respected, text ≥ 40 px, nothing clipped or empty.
2. Full render; `ffprobe` (1080×1920, 30 fps, duration), loudness check (`ffmpeg -af loudnorm=print_format=json`),
   audio/video in sync.
3. Contact sheet every 2 s, look at all of it. Fix and re-render as needed.

Report back briefly: output paths, duration, what you checked, anything unsure.
