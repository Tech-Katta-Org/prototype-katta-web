# Brief: Numbers to know reel (issue #79)

Make a 30–40 s step-format reel for Numbers to know, the same way the Database indexing reel was made. Your model and
recipe is the brief `/tmp/claude-0/s/618644276236/scratchpad/brief-78-reel.md` and its result,
`/home/user/prototype-katta-web/tools/video/database-indexing-reel/` (scenes.json, render/, scenes/steps.js,
README.md, POST.md, .gitignore). Follow that brief with these changes:

- Folder: `/home/user/prototype-katta-web/tools/video/numbers-to-know-reel/`. Names `numbers-to-know-reel` everywhere.
- Source: the final article `/home/user/prototype-katta-api/content/articles/concepts/numbers-to-know.json`; every
  number must match it.
- The one idea: **"Will dinner fit on one machine? Do the arithmetic before you shard."** Hook in the first 3 s (for
  example "Your design has twelve servers. Dinner fits on one."), then 4–6 steps: the peak's rates (orders 50 a second
  to link opens 350,000), one machine today (192 vCPUs, 768 GiB), what one primary takes (tens of thousands of simple
  queries a second) against Uber Eats' few hundred writes, the cache node (about a million requests a second) against
  350,000 link opens, the verdict; end "The full lesson is at tech dot katta dot cc."
- Example system is **Uber Eats** (`/home/user/context/08-VIDEOS-AND-REELS.md` section 2.1). Say once on screen:
  "Our own estimates, not Uber's."
- Stand-in voice: `VID/.venv/bin/python VID/standin_voice.py <folder>` (VID = tools/video; if `.venv` is missing,
  another agent is creating it with `setup_standin.sh`: wait for it rather than running setup twice; check every
  minute for up to 15 minutes).
- Checks as in the model: 1080×1920, 30–40 s, −14 LUFS, true peak ≤ −1 dBTP, contact sheet, cover, POST.md.
- The repo is on local branch `local/numbers-to-know`: **don't commit, push, switch branches or touch git stash.
  Never call any ElevenLabs tool.** Renders use `--jobs 2`.

Report (short): length, loudness, true peak, paths of the mp4, contact sheet, cover and POST.md, anything unsure.
