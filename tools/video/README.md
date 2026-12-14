# tools/video

## Publish a reel to Instagram

`publish_instagram.sh <reel-dir> [--dry-run] [--publish]`, e.g. `tools/video/publish_instagram.sh tools/video/caching-reel`.

- Reads `<reel-dir>/out/<slug>.mp4`, `out/cover.png` (converted to JPEG), and the caption and first comment from `POST.md`.
- Uploads both to the R2 bucket `katta-social` (`reels/<slug>.mp4`, `reels/<slug>-cover.jpg`; never deletes), checks the 24 h publishing quota, creates the Reels container and polls until FINISHED (max 5 min).
- Without `--publish` it stops there and prints the container id (it expires by itself after 24 h). `--publish` also publishes, posts the first comment and appends a line to `PUBLISHED.md`.
- `--dry-run` only prints the parsed caption and comment; no network calls.
- Needs `CF_ACCOUNT_ID`, or `CF_ACCOUNT_FILE` pointing at a file holding it. No tokens: the network proxy injects the Cloudflare and Instagram credentials.
