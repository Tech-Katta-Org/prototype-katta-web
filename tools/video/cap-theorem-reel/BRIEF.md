# Render brief: reel "Say no, or be wrong" (CAP theorem: when two copies can't talk)

Goal: a ~34-second vertical reel in the step format that makes an engineer stop scrolling, learn one idea (when two
regions can't talk, each side must refuse or accept, and you choose per feature) and visit tech.katta.cc for the full
lesson. Work in `/home/user/prototype-katta-web/tools/video/cap-theorem-reel/` (call it HERE). Base it on
`tools/video/networking-reel/` (read its README and render/ code; copy and adapt). Keep HERE self-contained with the
same layout. Do not commit or push.

Outputs:
- `HERE/out/cap-theorem-reel.mp4`: 1080x1920, 30 fps, H.264 yuv420p (High, CRF ~18), AAC 48 kHz 192k, `+faststart`,
  -14 LUFS, true peak <= -1 dBTP.
- `HERE/out/cover.png` and `HERE/out/contact-sheet.png`.

## Inputs
- Voice: `HERE/audio/reel.mp3` and `.words.json` (a stand-in until the real voice exists). The narration is in
  `scenes.json`. **Never call any ElevenLabs generating tool.**

## Beats (cue every beat from the word timestamps)
1. Hook "When two data centres can't talk, your database must say no, or be wrong.": four lines of 96 px text on frame 1,
   label "CAP · SYSTEM DESIGN", two region boxes and a pulsing link.
2. STEP 01 "At seven thirty, Virginia and Frankfurt lose their link.": two-region map, "19:30", the link breaks (red).
3. STEP 02 "Priya buys the last risotto in Frankfurt. The restaurant sells it, through Virginia.": two cards, both 1 -> 0.
4. STEP 03 "Refuse: Frankfurt says try again. The data stays right.": Priya's app with the error toast; running number green.
5. STEP 04 "Accept: both sales go through. One diner gets a refund.": two receipts, then a refund row; running number red.
6. THE FIX "Choose per feature: payments and stock refuse, menus and status accept.": a two-column table.
7. INTERVIEW TIP "In a system design interview, ask: should this refuse, or accept?"
8. End card "The full lesson is at tech dot katta dot cc.": THE FULL LESSON, the article title, tech.katta.cc, link in bio.

## Look and layout (strict)
- Page #121218, cards #1C1B24, lilac accent; red only for the cut link and the double sale; green only for the fix.
  Never marigold. Instrument Sans and Geist Mono.
- Safe area x 60-1020, y 250-1480; text >= 40 px; two-line sentence captions at y ~1380; frame 1 shows the hook.
- No music, no stock footage, no sound effects. Something moves at all times.
- Facts match the article: Virginia and Frankfurt, 19:30, the last risotto of the day's special, one London restaurant
  (Olive & Thyme), Priya's order $18.40.
- No other learning sites' names.

## Verify (required)
1. Sample frames at each beat; look at them. 2. Audit, full render, ffprobe, loudness. 3. Contact sheet, every tile.
