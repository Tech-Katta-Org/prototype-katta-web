# tools/video

## Publish a reel to Instagram

`publish_instagram.sh <reel-dir> [--dry-run] [--publish] [--story]`, e.g. `tools/video/publish_instagram.sh tools/video/caching-reel`.

- Reads `<reel-dir>/out/<slug>.mp4`, `out/cover.png` (converted to JPEG), and the caption and first comment from `POST.md`.
- Uploads both to the R2 bucket `katta-social` (`reels/<slug>.mp4`, `reels/<slug>-cover.jpg`; never deletes), checks the 24 h publishing quota, creates the Reels container and polls until FINISHED (max 5 min).
- Without `--publish` it stops there and prints the container id (it expires by itself after 24 h). `--publish` also publishes, posts the first comment and appends a line to `PUBLISHED.md`.
- `--dry-run` only prints the parsed caption and comment; no network calls.
- Needs `CF_ACCOUNT_ID`, or `CF_ACCOUNT_FILE` pointing at a file holding it. No tokens: the network proxy injects the Cloudflare and Instagram credentials.
- `--story` (only with `--publish`): once the reel is live, also publishes the same MP4 as a story (`media_type=STORIES`, polls to FINISHED, `media_publish`) and prints the story media id. A story failure never hides the reel: it logs a warning, still finishes, and exits non-zero at the very end (same for a failed first comment). Stories are limited to 60 s of video; `--dry-run --story` prints the plan and warns if the reel is longer.

## Comments and insights (replies are on: owner, 2026-12-15)

Same rules as above: no tokens in the scripts, the network proxy injects the Instagram and Cloudflare credentials.

- `ig_comments.sh list`: read-only. Walks every media of the account, reads comments with their replies, and prints a compact table of top-level comments that nobody from `tech.katta.cc` has answered yet (our own first comment is skipped).
- `ig_comments.sh reply <comment-id> "<text>"`: posts a public reply (`POST /{comment-id}/replies`). Used for real comments only, per REEL-FACTORY.md "Every run", item 7 (owner, 2026-12-15: "do anything and everything to grow the account").
- `ig_insights.sh [--save]`: prints a markdown report (date header, followers, one row per media with views, reach, saves, shares, likes, comments, total interactions, average watch time). A metric Meta rejects is dropped and noted in the report instead of failing. `--save` appends the report to the private R2 object `katta-videos/notes/instagram-insights.md` (the bucket's Worker serves only `videos/<slug>/`, so `notes/` is not public). The numbers go only there, never into git.
