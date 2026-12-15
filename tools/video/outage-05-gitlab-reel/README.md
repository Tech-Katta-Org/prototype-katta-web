# Reel: "GitLab deleted its own database" (Biggest outages ever, 5/10)

A vertical reel (1080x1920, 30 fps, 33.8 s) for Instagram, YouTube Shorts and LinkedIn about the GitLab database outage of 31 January 2017.
It is part 5 of the 10-part "Biggest outages ever" series and is built like reel 4 (`../outage-04-knight-capital-reel`): the same series tag, end
card, date card, palette and helpers (`render/scenes/outage.js` is a byte-for-byte copy). `PREPRODUCTION.md` is the source of truth for the facts,
the words and the scene table; the craft rules are in `../REEL-BRIEF.md`. The words are in `scenes.json` (`narration`, used as written), the
post is in `POST.md`.

**The voice is the real ElevenLabs voice (Ava)**: 32.6 s of voice plus a 1.2 s hold, 33.8 s in all, -14.4 LUFS integrated. Every picture is
cued from a spoken word (`S.cue('...')`). `audio/` is given and must not be regenerated: never run `prep_words.js`, never call ElevenLabs for
this reel. Never commit `audio/` or `out/`.

Facts: only GitLab's own postmortem of 31 January 2017 (see the PREPRODUCTION table). The art is generic: a database cylinder, PRIMARY / SECONDARY
boxes, a command card reading `delete data/` (not a real shell command), five generic backup-type cards, a COPY card, a LIVE window. No logo, no
engineer named, no mocking.

```
scenes.json              the narration, the caption chunks (27) and the hold after the voice (1.2 s)
audio/reel.mp3           the voice-over; audio/reel.words.json has every word's start and end
render/
  scenes/outage.js       shared with reels 1 to 4 (unchanged): series tag (5/10), end card, date card, palette, motion helpers
  scenes/reel.js         this reel; every time in it is a word cue. Beat by beat, with its first word and time:
                           1 hook     frame 0 (= the cover): series tag, "GitLab DELETED its own database" ("deleted" coral), the hero cylinder
                                      PRODUCTION DB already draining (62 % to 0 %, linear, landing on "accident" 3.68) with data blocks hopping
                                      into a trash can; "By" 3.44 the kinetic BY ACCIDENT
                           2 date     "January" 4.88 the month, the day 31 slams in 0.2 s later, "2017" 5.52 the year, tag LATE AT NIGHT + moon
                           3 replica  "Late" 7.12 PRIMARY and SECONDARY (SECONDARY behind: 8 of 12 blocks), "replication" 8.40 a dashed arrow that
                                      never catches up, "ran" 9.68 the command card, "delete" 10.16 the aim arrow at SECONDARY, "wrong" 10.80
                                      the arrow snaps to PRIMARY and its outline turns coral
                           4 gone     "About" 12.08 the counter climbs to 300 (lands just after "300" starts), "gigabytes" 12.88 GB and the 32
                                      blocks of PRIMARY vanish one by one, "gone" 14.24 the last ones and the kinetic GONE
                           5 backups  "backups" 15.44 five numbered slots, "five" 16.48 they fill (DUMP, SNAPSHOT, REPLICA, OFFSITE COPY,
                                      ARCHIVE), "none" 17.68 WORKING: 0 OF 5, "reliably" 18.28 a coral disc with a white cross on each card
                           6 copy     "six-hour-old" 19.60 the COPY card and a clock sweeping six hours, "copy" 20.40, "saved" 20.88 it dives in
                                      and the cylinder refills to 76 % (the hatched gap is 6 H LOST), "streamed" 22.04 a LIVE window, "live" 23.04
                           7 lesson   "The lesson" 23.92 two BACKUP lanes, "never" 25.76 the top one gets ? UNTESTED, "restored" 26.00 RESTORE TEST
                                      and the bottom one gets a white check, "isn't" 26.80 the top lane turns coral, "backup" 27.28 a cross
                           8 end card "That's part" 28.24: PART 5/10, "Next: one regex took down Cloudflare", a small copy of the frame-0
                                      cylinder and trash can, "Follow for part 6", tech.katta.cc
  engine.js, kit.js      frame engine (captions with word highlight, audit incl. drawn art, lint) and drawing helpers
  common.css, fonts/     tech.katta.cc's dark theme and the colour scheme, Instrument Sans, Geist Mono
  prep_data.js           builds render/data.js and timeline.json; it stops if the narration in scenes.json is not word for word the
                         words in audio/reel.words.json
  render.js              --png t1,t2 sample frames | --cover (frame 0) | --audit | --lint | --video [--jobs 4]
  compose.py             normalises the voice (-14 LUFS, true peak under -1 dBTP after AAC), muxes, writes the contact sheet
out/                     generated, not committed: outage-05-gitlab-reel.mp4, cover.png, contact-sheet.png, review/sheet.png
```

`render/data.js`, `render/timeline.json`, `audio/` and `out/` are generated or given, and not committed (see `.gitignore`).

## Colours and rules

Coral is failure (the drain, the wrong target, the crossed backups, the lost hours); lilac `#E8D2FF` and periwinkle are healthy and the fix (the
refilled cylinder, the restored backup); white is the good state (the check). Checked every 0.1 s by `--audit`: every visible text is inside
x 60-1020, y 250-1480 and at least 48 px, and every drawn shape stays out of the right 150 px, the top 250 px and at least 24 px above the caption
pill. The hero cylinder is 620 px wide; art reaches y 1230-1280. Labels sit inside their tiles with at least 20 px of padding.

Known simplification: the hook's cylinder drains to 0 %. GitLab's postmortem says about 300 GB was removed before it was stopped; the drawing
rounds that to "all of it" to match the spoken "deleted the production database".

## Rebuild

From this folder, with Node, Python 3 (Pillow), ffmpeg and a browser that Playwright can drive (`NODE_PATH` must find `playwright`;
`CHROME_PATH` can point at an installed Chrome):

```sh
export NODE_PATH=$(npm root -g)
node render/prep_data.js
node render/render.js --lint              # which main graphic is on screen over time (an EMPTY line is a dead moment)
node render/render.js --audit             # text and art inside the safe areas, text >= 48 px
node render/render.js --video --jobs 4    # out/video-noaudio.mp4
node render/render.js --cover             # out/cover.png (frame 0)
python3 render/compose.py                 # out/outage-05-gitlab-reel.mp4 and out/contact-sheet.png
```

To check a moment while changing the scene: `node render/render.js --png 4.4,9.5,18` writes `out/samples/`.
