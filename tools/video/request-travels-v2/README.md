# Video: What happens when you type www.google.com?

The narrated explainer for syllabus 01.01 (slug `request-travels`). 13 scenes, 16:9, 1920x1080 at 30 fps, about
4:11 with the stand-in voice (Kokoro, `../standin_voice.py`). The real voice will run a little longer. It follows
context `08-VIDEOS-AND-REELS.md`; the words come from the story script and are used as written (scene 5 has no voice).

```
scenes.json          the scenes: id, heading, narration (what the voice says), visuals (what the screen shows)
audio/               stand-in voice: <id>.mp3 and <id>.words.json (word timings). Not committed.
render/
  scenes/<id>.js     one scene: what appears and when, cued from the spoken words
  engine.js          the timeline: seek(t) draws the frame at time t. Holds the camera, the globe and the
                     time bar, which carry on across scenes (no cuts), plus captions, lint() and audit()
  kit.js             shared shapes (phone, padlock, servers, paths) and text measuring
  common.css         the look: dark page, one colour per part, coral for the request, white for the answer
  fonts/, vendor/    Instrument Sans, Geist Mono; d3-geo, topojson and the world land outline
  prep_data.js       builds render/data.js and render/timeline.json from scenes.json and audio/
  render.js          --png t1,t2 [--scene sNN] for still frames; --all [--jobs N] renders the whole video
  compose.py         joins the parts, mixes and normalises the audio (-16 LUFS), writes the draft MP4,
                     the .srt, chapters.txt, check frames and the contact sheet
  lint.js, audit.js  lint lists which panels are on screen over time and flags empty moments;
                     audit sweeps every 0.25 s for text outside the frame, under 28 px, or overlapping
```

## Rebuild

From this folder, with Node, Python 3, ffmpeg, Google Chrome and playwright-core (`CHROME_PATH` can point at another
Chrome or Chromium):

```sh
bash ../setup_standin.sh                       # once: the stand-in voice models (free, runs locally)
python3 ../standin_voice.py .                  # writes audio/ from scenes.json
node render/prep_data.js                       # builds data.js and timeline.json
node render/render.js --all --jobs 5           # frames to out/seg/*.ts (about 4 minutes)
python3 render/compose.py --name request-travels-standin-draft-v2   # the MP4 (name is yours), .srt, chapters.txt
```

`scenes.json` has a `spoken` map (written word to how the stand-in voice says it, e.g. `www.google.com` is said
"w w w dot google dot com"); the captions and the narration keep the written form.

`out/`, `audio/`, `render/data.js` and `render/timeline.json` are generated and not committed. To check a moment,
run `node render/render.js --png 12,80,150 --out out/samples`, then look at the PNGs and `out/contact-sheet.png`.

## Chapter markers

`out/chapters.txt` lists the start of each scene for the video player.
