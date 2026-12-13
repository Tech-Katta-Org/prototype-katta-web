# Video hosting: video.katta.cc

The article videos, served ad-free from our own Cloudflare R2 bucket. Issue #63.

| Piece | What |
|---|---|
| R2 bucket `katta-videos` | `videos/<slug>/master.m3u8`, the rendition playlists `r0`–`r3`, 6-second segments, `poster.jpg`, `meta.json` |
| Worker `katta-video` (`worker.js`) | `video.katta.cc`: `/watch/<slug>` player page, `/v/<slug>/<file>` the stream, `PUT /_upload/<key>` uploads |
| `package.sh` | a finished MP4 → HLS: 1080p 3 Mbps, 720p 1.6, 480p 0.8, 360p 0.45, AAC 128k; poster; `captions.vtt` from the `.srt` beside the MP4 |
| `upload.mjs` | uploads a packaged folder, then `meta.json` last (with `"captions": true` when the folder has `captions.vtt`) |

## How access works

- `meta.json` is `{"title": "...", "access": "free" | "paid", "captions": true}` (`captions` only when there is a
  `captions.vtt`: the player then offers English captions, off by default because the videos have them drawn in). A video without it is never served.
- The player loads only the playlists until the reader presses play, so an article page that shows it costs almost
  nothing for readers who don't watch.
- **Free:** anyone can watch; every file is cached at Cloudflare's edge for a year (files never change in
  place: upload a new cut under a new slug, e.g. `redis-v2`).
- **Paid:** each request needs `?t=<expiry>.<signature>`, an HMAC-SHA256 of `<slug>.<expiry>` keyed with the Worker
  secret `VIDEO_SIGNING_KEY`. The API will issue these to signed-in users (follow-up; until the secret exists, paid
  videos are refused). The Worker writes the token onto every URI in a paid playlist, so hls.js and native HLS
  players both send it. The token is checked on every request, so its **expiry must outlast the video**: the API
  should give at least the video's length plus an hour (a day is fine).
- **Changing a video between free and paid needs a new slug.** Free files are cached for a year at the edge and in
  browsers, and each Worker instance remembers `meta.json` for a minute, so editing `meta.json` in place doesn't
  lock a video that was free.
- Uploads need the header `x-upload-token`. The Worker holds only its SHA-256 (`UPLOAD_TOKEN_SHA256`, a plain
  variable: a hash is not a secret). Never write the token itself anywhere.

## Embedding

```html
<iframe src="https://video.katta.cc/watch/<slug>" allow="fullscreen; picture-in-picture" allowfullscreen
        style="width:100%;aspect-ratio:16/9;border:0" title="Video: <title>"></iframe>
```

The page may only be framed by `*.katta.cc`. It loads hls.js 1.7.4 from jsDelivr, pinned with an SRI hash.

On the site, an article's video is a line in `frontend/site3d/scripts/videos.js`:
`'concepts/networking-essentials': { embed: 'networking-essentials', length: '8:53' }`. The site's CSP allows frames
from `https://video.katta.cc` (`frontend/hosting/routes.json`).

## Publishing a video

Only finished videos with the real voice: never a stand-in draft.

```sh
bash tools/video-hosting/package.sh out/redis.mp4 /tmp/hls/redis
UPLOAD_TOKEN_FILE=<file holding the token> node tools/video-hosting/upload.mjs /tmp/hls/redis redis free "Redis: one fast server, many data structures"
```

## Deploying the Worker

The Worker is deployed with the Cloudflare API (it is not part of the site's Deploy workflow): script
`katta-video`, module `worker.js`, bindings `VIDEOS` (R2 bucket `katta-videos`) and `UPLOAD_TOKEN_SHA256` (plain
text), custom domain `video.katta.cc`. `VIDEO_SIGNING_KEY` is added as a secret when the API side exists.

## Cost

R2 storage is $0.015 per GB-month after the free 10 GB, reads $0.36 per million after 10 million a month, and
nothing for bandwidth. 700 minutes of video in four renditions is about 40 GB.

## Rendering and uploading in GitHub Actions

- **Render videos** starts two ways. By hand (Actions, Run workflow): give the lessons (folder names under `tools/video`, a name ending in `-reel` is a reel) and the branch that holds them. Or by pushing to a `video/**` or `claude/**` branch: it renders the lessons that push changed, at the pushed commit, and always uploads. It does not run on `main` (a merge must not render again) or on pull requests (a stranger's code must never run beside the upload key). Each lesson renders in its own job, side by side, and uploads as `NAME-draft` with the stand-in voice as soon as it has rendered, then checks that it plays. The MP4 and the HLS package are kept as run artifacts for 14 days.
  - What a push renders: a lesson (the first folder under `tools/video/`) that changed on the branch since it left `main` *and* in this push. The second condition keeps a merge of `main` into the branch from rendering every lesson `main` brought in. On a new branch, or after a force push, the first condition alone decides.
  - What it skips, with the reason in the run log and summary: a push that changed only `.md` files in a lesson (a plan such as `STRUCTURE.md`), files directly in `tools/video/` (shared scripts), a lesson that is gone or has no `scenes.json` or `render/render.js` at that commit, and a folder name that is not lowercase letters, digits and dashes. If nothing is left, the render job is skipped.
  - `[skip ci]` in the commit message pushes without rendering anything.
  - A newer push to the same branch cancels the older render of the same lesson (not of other lessons). Two branches that change the same lesson write the same `NAME-draft`, so the last one to upload wins. By-hand runs are never cancelled.
  - `ci_plan.py` does the choosing for both ways (`python3 -m unittest tools/video-hosting/ci_plan_test.py` tests it).
- **Upload videos**: uploads packages from earlier Render videos runs again, for example after the upload key changed.
- **Upload key hash**: prints the SHA-256 of the `VIDEO_UPLOAD_KEY` secret, to set as `UPLOAD_KEY_SHA256` on the katta-video Worker. Uploads need that secret.

Scripts: `ci_render_one.sh` (voice, figures, render, package), `ci_upload_one.sh` and `upload_draft.mjs` (upload and check), `ci_ready_figs.sh` (builds a lesson's article figures for the video even when its article isn't on the 3D site yet), `ci_step.sh` (shows a failed step's last lines as an error on the run).
