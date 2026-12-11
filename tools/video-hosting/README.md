# Video hosting: video.katta.cc

The article videos and reels, served ad-free from our own Cloudflare R2 bucket. Issue #63. Since 2026-12-10 the
site root, <https://video.katta.cc/>, is the owner's **library**: every video and reel we have made, including stand-in
voice drafts, silent ones and ones not merged yet, so they can all be watched and reviewed in one place.

| Piece | What |
|---|---|
| R2 bucket `katta-videos` | `videos/<slug>/master.m3u8`, the rendition playlists `r0`–`r3`, 6-second segments, `poster.jpg`, `meta.json` |
| Worker `katta-video` (`worker.js`) | `video.katta.cc`: `/` the library, `/watch/<slug>` player page, `/v/<slug>/<file>` the stream, `PUT /_upload/<key>` uploads |
| `package.sh` | a finished MP4 → HLS: 1080p 3 Mbps, 720p 1.6, 480p 0.8, 360p 0.45, AAC 128k; poster; `captions.vtt` from the `.srt` beside the MP4. A 9:16 reel is scaled by width (1080, 720, 480, 360 wide); a video without sound packages too |
| `upload.mjs` | uploads a packaged folder, then `meta.json` last (with `"captions": true` when the folder has `captions.vtt`, and the library fields below) |

## The library

`GET /` lists every `videos/<slug>/meta.json` in the bucket (the listing is paginated), as cards in two sections,
**Videos** and **Reels**, newest upload first. A card shows the poster, title, length, badges (**draft**, **stand-in
voice** / **silent** / **real voice**, **free** / **paid**), the source text (the repo and PR, or the branch) and a
link to `/watch/<slug>`. Slugs that start with `test-` are hidden. The page is built once a minute per Worker
instance (an upload through that instance rebuilds it at once), is `noindex`, and cannot be framed. A reel plays at
9:16 and fits the window's height; the watch page shows a small "Library" link when it is opened on its own (not
inside an article's frame).

## How access works

- `meta.json` is `{"title": "...", "access": "free" | "paid", "captions": true}` (`captions` only when there is a
  `captions.vtt`: the player then offers English captions, off by default because the videos have them drawn in). A video without it is never served.
  The library reads these optional fields, which `upload.mjs` writes: `kind` (`video` | `reel`, default video),
  `draft` (true), `voice` (`stand-in` | `real` | `none`), `source` (free text, e.g. `prototype-katta-web #81`),
  `length` (`m:ss`, computed from the playlist unless given) and `uploaded` (ISO date).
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
- A second credential, the session upload key (owner, 2026-12-10), goes in `x-upload-key`; the Worker holds its
  SHA-256 in `UPLOAD_KEY_SHA256`. `upload.mjs` sends it when run with `UPLOAD_KEY_FILE=<file>`. Either credential works.

## Embedding

```html
<iframe src="https://video.katta.cc/watch/<slug>" allow="fullscreen; picture-in-picture" allowfullscreen
        style="width:100%;aspect-ratio:16/9;border:0" title="Video: <title>"></iframe>
```

The page may only be framed by `*.katta.cc`. It loads hls.js 1.7.4 from jsDelivr, pinned with an SRI hash.

On the site, an article's video is a line in `frontend/site3d/scripts/videos.js`:
`'concepts/networking-essentials': { embed: 'networking-essentials', length: '8:53' }`. The site's CSP allows frames
from `https://video.katta.cc` (`frontend/hosting/routes.json`).

## Publishing a video or reel

Everything goes up, drafts included (owner, 2026-12-10): a stand-in-voice or silent render is uploaded under the
slug `<name>-draft` (a reel: `<name>-reel-draft`), labelled in the library, so the owner can review it. The real-voice
cut later gets the clean slug (`<name>`), because files never change in place. Drafts go up `free` for now.

```sh
bash tools/video-hosting/package.sh out/redis.mp4 /tmp/hls/redis-draft
UPLOAD_TOKEN_FILE=<file holding the token> node tools/video-hosting/upload.mjs /tmp/hls/redis-draft redis-draft free \
  "Redis: one fast server, many data structures" --kind video --draft --voice stand-in --source "prototype-katta-web #NN"
```

Options of `upload.mjs` after the four arguments: `--kind video|reel`, `--draft`, `--voice stand-in|real|none`,
`--source "<text>"`, `--length m:ss`. A finished real-voice video: no `--draft`, `--voice real`.

## Deploying the Worker

The Worker is deployed with the Cloudflare API (it is not part of the site's Deploy workflow): script
`katta-video`, module `worker.js`, bindings `VIDEOS` (R2 bucket `katta-videos`) and `UPLOAD_TOKEN_SHA256` (plain
text), custom domain `video.katta.cc`. `VIDEO_SIGNING_KEY` is added as a secret when the API side exists.

## Cost

R2 storage is $0.015 per GB-month after the free 10 GB, reads $0.36 per million after 10 million a month, and
nothing for bandwidth. 700 minutes of video in four renditions is about 40 GB.

## Rendering and uploading in GitHub Actions

- **Render videos** (Actions, run by hand): give the lessons (folder names under `tools/video`, a name ending in `-reel` is a reel) and the branch that holds them. Each lesson renders in its own job, side by side, and uploads as `NAME-draft` with the stand-in voice as soon as it has rendered, then checks that it plays. The MP4 and the HLS package are kept as run artifacts for 14 days.
- **Upload videos**: uploads packages from earlier Render videos runs again, for example after the upload key changed.
- **Upload key hash**: prints the SHA-256 of the `VIDEO_UPLOAD_KEY` secret, to set as `UPLOAD_KEY_SHA256` on the katta-video Worker. Uploads need that secret.

Scripts: `ci_render_one.sh` (voice, figures, render, package), `ci_upload_one.sh` and `upload_draft.mjs` (upload and check), `ci_ready_figs.sh` (builds a lesson's article figures for the video even when its article isn't on the 3D site yet), `ci_step.sh` (shows a failed step's last lines as an error on the run).
