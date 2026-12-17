#!/usr/bin/env bash
# Publish a finished reel to the Tech Katta Instagram account.
#
# Usage: publish_instagram.sh <reel-dir> [--dry-run] [--publish] [--story] [--from-bucket]
#   (no flags)  upload to R2, create the IG container, wait for FINISHED, print its id
#   --dry-run   parse POST.md and print the caption; no network calls
#   --publish   additionally media_publish and log to PUBLISHED.md
#               It never comments: the owner turned off all automated comments on 2026-12-17,
#               after Meta blocked the app's API access for unusual activity.
#   --from-bucket  skip the upload: post the MP4 and cover already in katta-social (reels/<slug>.mp4,
#               reels/<slug>-cover.jpg). For a fresh container, where out/ is gone but the files are up.
#   --story     with --publish: after the reel is live, also publish the same MP4 as a story.
#               A story failure never hides the reel's success: it logs a warning and the
#               script exits non-zero only at the very end. (With --dry-run it just prints the plan.)
#
# Auth: none is handled here. The agent network proxy injects the Cloudflare and
# Instagram credentials, so no token ever appears in this script, its args or its logs.

# -e/-u/pipefail so a failed step can never fall through to a later publish step.
set -euo pipefail

# Where PUBLISHED.md lives, independent of the caller's cwd.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# The Tech Katta IG business account; the container and publish calls are scoped to it.
readonly IG_USER_ID="17841476592372027"
# Pinned Graph API version so Meta's default-version changes can't alter behaviour silently.
readonly GRAPH="https://graph.facebook.com/v23.0"
# R2 bucket holding every posted reel; Instagram must fetch the video from a public URL.
readonly R2_BUCKET="katta-social"
# Public r2.dev base of that bucket. This session's network cannot fetch it, but Meta's
# servers can, which is all Instagram needs (container creation fails if it is not public).
readonly PUBLIC_BASE="https://pub-72de9473f6884e22aa896a4ca624b9f8.r2.dev/reels"
# Poll budget: Instagram transcodes asynchronously; 30 x 10 s = the 5 min cap.
readonly POLL_INTERVAL=10
readonly POLL_MAX=30
# Published-posts log, append-only so there is a record of what went out and when.
readonly PUBLISHED_LOG="$SCRIPT_DIR/PUBLISHED.md"

DRY_RUN=0
DO_PUBLISH=0
DO_STORY=0
# 1 = the files are already public in katta-social, so nothing is uploaded and out/ isn't needed.
FROM_BUCKET=0
# Set to 1 by any non-fatal failure (the story) so the script finishes the
# remaining steps but still exits non-zero at the very end.
LATE_FAILURE=0
REEL_DIR=""
TMP=""

# One-line failure exit so every error is clear and goes to stderr with a nonzero code.
die() { echo "ERROR: $*" >&2; exit 1; }

# Short usage text, shown on bad arguments.
usage() { echo "Usage: $0 <reel-dir> [--dry-run] [--publish] [--story] [--from-bucket]" >&2; exit 2; }

# Non-fatal problem: say so on stderr and remember it for the final exit code, so a
# secondary step failing can never mask or undo a post that already went out.
warn_late() { echo "WARN: $*" >&2; LATE_FAILURE=1; }

# Temp files (JPEG cover, parsed text) must not leak into the repo or outlive the run.
cleanup() { [ -n "$TMP" ] && rm -rf "$TMP"; return 0; }

# Parse the CLI; --dry-run and --publish together would be contradictory, so reject it.
parse_args() {
  while [ $# -gt 0 ]; do
    case "$1" in
      --dry-run) DRY_RUN=1 ;;
      --publish) DO_PUBLISH=1 ;;
      --story) DO_STORY=1 ;;
      --from-bucket) FROM_BUCKET=1 ;;
      -h|--help) usage ;;
      -*) usage ;;
      *) [ -z "$REEL_DIR" ] || usage; REEL_DIR="$1" ;;
    esac
    shift
  done
  [ -n "$REEL_DIR" ] || usage
  if [ "$DRY_RUN" = 1 ] && [ "$DO_PUBLISH" = 1 ]; then die "--dry-run and --publish are mutually exclusive"; fi
  # A story is a second public post; require the explicit --publish (or a --dry-run preview)
  # so --story alone can never be read as "also post this" without the reel being posted.
  if [ "$DO_STORY" = 1 ] && [ "$DO_PUBLISH" = 0 ] && [ "$DRY_RUN" = 0 ]; then die "--story needs --publish"; fi
  [ -d "$REEL_DIR" ] || die "reel dir not found: $REEL_DIR"
}

# Extract the caption from POST.md with python3 (multi-line fenced block
# and backtick parsing are fragile in pure shell). Writes caption.txt to $TMP.
parse_post() {
  python3 -I - "$POST_MD" "$TMP/caption.txt" <<'PY'
import re, sys
post, cap_out = sys.argv[1:3]
lines = open(post, encoding="utf-8").read().split("\n")

# Caption: the first fenced block after the "## Caption" heading.
try:
    i = next(n for n, l in enumerate(lines) if l.strip() == "## Caption")
except StopIteration:
    sys.exit("POST.md has no '## Caption' section")
j = next((n for n in range(i + 1, len(lines)) if lines[n].startswith("```")), None)
if j is None:
    sys.exit("no fenced caption block after '## Caption'")
k = next((n for n in range(j + 1, len(lines)) if lines[n].startswith("```")), None)
if k is None:
    sys.exit("caption fence is never closed")
caption = "\n".join(lines[j + 1:k]).strip()
if not caption:
    sys.exit("caption block is empty")

# A POST.md's '- **First comment**' line is ignored on purpose: no automated comments.
open(cap_out, "w", encoding="utf-8").write(caption)
PY
}

# Resolve the Cloudflare account id from env, else from a file. It is never echoed:
# it only lives in the request URL, and curl -sS does not print URLs on errors.
load_account_id() {
  if [ -n "${CF_ACCOUNT_ID:-}" ]; then
    ACCOUNT="$CF_ACCOUNT_ID"
  elif [ -n "${CF_ACCOUNT_FILE:-}" ] && [ -r "$CF_ACCOUNT_FILE" ]; then
    ACCOUNT="$(tr -d '[:space:]' < "$CF_ACCOUNT_FILE")"
  else
    # Scheduled runs start in fresh containers with no env or scratch file, so ask the
    # API (the proxy authenticates it); the token sees exactly one account.
    ACCOUNT="$(curl -sS https://api.cloudflare.com/client/v4/accounts | python3 -c 'import json,sys;r=json.load(sys.stdin)["result"];print(r[0]["id"] if len(r)==1 else "")')"
  fi
  [ -n "$ACCOUNT" ] || die "Cloudflare account id is empty"
}

# Read one top-level/nested field from a JSON string (python3 per the no-jq rule).
# $1 = JSON, $2 = dotted path. Prints nothing if absent.
json_get() {
  python3 -I -c '
import json, sys
try:
    v = json.loads(sys.argv[1])
    for p in sys.argv[2].split("."):
        v = v[int(p)] if isinstance(v, list) else v[p]
    print(v if not isinstance(v, (dict, list)) else json.dumps(v))
except Exception:
    pass
' "$1" "$2"
}

# Fail loudly if a Graph response carries an "error" object (HTTP can still be 200-ish
# on some paths). Prints only Meta's error message/code, never request headers.
graph_check() {
  python3 -I -c '
import json, sys
raw = sys.argv[1]
try:
    d = json.loads(raw)
except Exception:
    sys.exit("non-JSON response from Graph API: " + raw[:300])
if isinstance(d, dict) and "error" in d:
    e = d["error"]
    sys.exit("Graph API error %s: %s" % (e.get("code"), e.get("message")))
' "$1"
}

# GET against the Graph API; the proxy adds the token. $1 = path (+query).
graph_get() {
  local out
  out="$(curl -sS --max-time 60 "$GRAPH/$1")" || die "curl failed for GET $1"
  graph_check "$out" || die "GET $1 failed"
  printf '%s' "$out"
}

# POST form fields to the Graph API using --form-string so caption text (which may start
# with @ or <) is never interpreted by curl. $1 = path, rest = key=value fields.
graph_post() {
  local path="$1" out; shift
  local args=() f
  for f in "$@"; do args+=(--form-string "$f"); done
  out="$(curl -sS --max-time 120 -X POST "${args[@]}" "$GRAPH/$path")" || die "curl failed for POST $path"
  graph_check "$out" || die "POST $path failed"
  printf '%s' "$out"
}

# Upload one file to R2 via the Cloudflare API and verify success:true.
# Objects are only ever PUT, never deleted: the owner keeps every posted MP4.
# $1 = local file, $2 = object key, $3 = content-type.
r2_put() {
  local out
  out="$(curl -sS --max-time 900 -X PUT -H "Content-Type: $3" --data-binary "@$1" \
    "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT/r2/buckets/$R2_BUCKET/objects/$2")" \
    || die "curl failed uploading $2"
  case "$out" in
    *'"success":true'*|*'"success": true'*) echo "uploaded $2" ;;
    *) die "R2 upload of $2 did not return success:true: ${out:0:300}" ;;
  esac
}

# Stop before creating anything if the rolling 24 h publishing quota is spent, since a
# container created over quota would only fail later at publish time.
check_quota() {
  local out usage total
  out="$(graph_get "$IG_USER_ID/content_publishing_limit?fields=quota_usage,config")"
  usage="$(json_get "$out" data.0.quota_usage)"
  total="$(json_get "$out" data.0.config.quota_total)"
  [ -n "$usage" ] || die "could not read quota_usage from: ${out:0:300}"
  echo "publishing quota used (24 h): $usage / ${total:-?}"
  if [ -n "$total" ] && [ "$usage" -ge "$total" ]; then die "24 h publishing quota is used up"; fi
}

# Poll the container until Instagram finishes processing the video. ERROR/EXPIRED are
# terminal, so fail at once; otherwise give up after the 5 min budget. $1 = container id
# (defaults to the reel's), so the story container can reuse the same loop.
wait_container() {
  local cid="${1:-$CONTAINER}" out code i
  for ((i = 1; i <= POLL_MAX; i++)); do
    # "|| die" because the story path runs inside an "||" list where set -e is off.
    out="$(graph_get "$cid?fields=status_code,status")" || die "polling container $cid failed"
    code="$(json_get "$out" status_code)"
    echo "container status [$i/$POLL_MAX]: ${code:-unknown}"
    case "$code" in
      FINISHED) return 0 ;;
      ERROR|EXPIRED) die "container ended as $code: $(json_get "$out" status)" ;;
    esac
    sleep "$POLL_INTERVAL"
  done
  die "container $cid not FINISHED after $((POLL_INTERVAL * POLL_MAX)) s"
}

# Instagram stories take video of 60 s at most; a longer reel would publish fine and then
# fail as a story, so say so up front. Advisory only (needs ffprobe, skipped if absent).
warn_story_length() {
  command -v ffprobe >/dev/null || return 0
  local d
  d="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$MP4" 2>/dev/null || true)"
  [ -n "$d" ] || return 0
  if python3 -I -c 'import sys; sys.exit(0 if float(sys.argv[1]) > 60 else 1)' "$d"; then
    echo "WARN: video is ${d%.*} s long; stories are limited to 60 s, so the story step will likely fail" >&2
  fi
}

# Append one line to PUBLISHED.md (header on first use). Only date/slug/permalink/media id:
# no secrets, so the log is safe to commit.
log_published() {
  if [ ! -f "$PUBLISHED_LOG" ]; then
    printf '# Published reels\n\n| Date | Slug | Permalink | Media id |\n|---|---|---|---|\n' > "$PUBLISHED_LOG"
  fi
  printf '| %s | %s | %s | %s |\n' "$(date -u +%Y-%m-%d)" "$SLUG" "$1" "$2" >> "$PUBLISHED_LOG"
}

# The irreversible part, only reached with --publish: publish, read back the permalink, log,
# so a live post is never left unrecorded. No comment is posted (owner, 2026-12-17).
publish_reel() {
  local out media info permalink
  out="$(graph_post "$IG_USER_ID/media_publish" "creation_id=$CONTAINER")"
  media="$(json_get "$out" id)"
  [ -n "$media" ] || die "media_publish returned no id: ${out:0:300}"
  info="$(graph_get "$media?fields=permalink,media_product_type,timestamp")"
  permalink="$(json_get "$info" permalink)"
  echo "published: $permalink (media id $media, type $(json_get "$info" media_product_type))"
  log_published "$permalink" "$media"
  echo "logged to $PUBLISHED_LOG"
}

# Publish the same MP4 as a story (--story). The MP4 is already public at PUBLIC_BASE from
# the reel upload, so no second upload. Run it inside "( ... ) || warn_late" so any die in
# here ends only this subshell: the reel stays published and logged, and the failure
# surfaces in the exit code at the end. The container is created only now, after the reel
# is live, because a story is the optional extra and must never delay or block the reel.
publish_story() {
  local out cid story info
  out="$(graph_post "$IG_USER_ID/media" "media_type=STORIES" "video_url=$PUBLIC_BASE/$SLUG.mp4")" \
    || die "story container creation failed"
  cid="$(json_get "$out" id)"
  [ -n "$cid" ] || die "story container creation returned no id: ${out:0:300}"
  echo "story container created: $cid"
  wait_container "$cid"
  out="$(graph_post "$IG_USER_ID/media_publish" "creation_id=$cid")" || die "story media_publish failed"
  story="$(json_get "$out" id)"
  [ -n "$story" ] || die "story media_publish returned no id: ${out:0:300}"
  # The permalink is only a convenience: a failed lookup must not turn a live story into a failure.
  info="$(graph_get "$story?fields=permalink" 2>/dev/null)" || info=""
  echo "story published: media id $story ${info:+($(json_get "$info" permalink))}"
}

main() {
  parse_args "$@"
  REEL_DIR="${REEL_DIR%/}"
  SLUG="$(basename "$(cd "$REEL_DIR" && pwd)")"
  MP4="$REEL_DIR/out/$SLUG.mp4"
  COVER_PNG="$REEL_DIR/out/cover.png"
  POST_MD="$REEL_DIR/POST.md"

  # Refuse a reel already in the publish log: two sessions once posted the same reel 4 hours
  # apart (2026-12-17), and Instagram's API can't delete the duplicate, so stop it before upload.
  if [ "$DO_PUBLISH" = 1 ] && grep -q "| $SLUG |" "$PUBLISHED_LOG" 2>/dev/null; then
    die "$SLUG is already in PUBLISHED.md; refusing to post it twice"
  fi

  # Validate every input up front so we fail before any upload.
  [ -f "$POST_MD" ] || die "missing $POST_MD"
  if [ "$FROM_BUCKET" = 0 ]; then
    [ -f "$MP4" ] || die "missing reel video $MP4"
    [ -f "$COVER_PNG" ] || die "missing cover $COVER_PNG"
  fi

  TMP="$(mktemp -d)"
  trap cleanup EXIT
  parse_post || die "could not parse $POST_MD"
  CAPTION="$(cat "$TMP/caption.txt")"

  if [ "$DRY_RUN" = 1 ]; then
    echo "slug: $SLUG"
    echo "video: $MP4"
    echo "cover: $COVER_PNG"
    echo "--- caption ---"; printf '%s\n' "$CAPTION"
    if [ "$DO_STORY" = 1 ]; then
      # Stories accept video up to 60 s; warn now rather than after the reel is already live.
      echo "--- story ---"
      echo "would also publish $MP4 as a story (media_type=STORIES, video_url=$PUBLIC_BASE/$SLUG.mp4)"
      warn_story_length
    fi
    echo "(dry run: no network calls)"
    return 0
  fi

  command -v curl >/dev/null || die "curl is required"
  if [ "$FROM_BUCKET" = 1 ]; then
    # Instagram fetches these URLs itself, so a missing file would only fail later, after a
    # container was made; check both are public now instead.
    for f in "$SLUG.mp4" "$SLUG-cover.jpg"; do
      [ "$(curl -s -o /dev/null -w '%{http_code}' -I "$PUBLIC_BASE/$f")" = 200 ] || die "not public in katta-social: $f"
    done
  else
    command -v ffmpeg >/dev/null || die "ffmpeg is required to convert the cover to JPEG"
    load_account_id

    # Instagram's cover_url only accepts JPEG; -q:v 2 keeps it near-lossless.
    ffmpeg -v error -y -i "$COVER_PNG" -q:v 2 "$TMP/cover.jpg" || die "cover JPEG conversion failed"

    r2_put "$MP4" "reels/$SLUG.mp4" "video/mp4"
    r2_put "$TMP/cover.jpg" "reels/$SLUG-cover.jpg" "image/jpeg"
  fi

  check_quota

  local out
  out="$(graph_post "$IG_USER_ID/media" \
    "media_type=REELS" "video_url=$PUBLIC_BASE/$SLUG.mp4" "cover_url=$PUBLIC_BASE/$SLUG-cover.jpg" \
    "share_to_feed=true" "caption=$CAPTION")"
  CONTAINER="$(json_get "$out" id)"
  [ -n "$CONTAINER" ] || die "container creation returned no id: ${out:0:300}"
  echo "container created: $CONTAINER"

  wait_container
  echo "container $CONTAINER is FINISHED"

  if [ "$DO_PUBLISH" = 1 ]; then
    publish_reel
    if [ "$DO_STORY" = 1 ]; then
      warn_story_length
      ( publish_story ) || warn_late "the reel is live, but publishing the story failed"
    fi
    # Deferred non-zero exit: every step that could run has run, and the failure is not hidden.
    [ "$LATE_FAILURE" = 0 ] || exit 1
  else
    echo "not publishing (no --publish). Container id: $CONTAINER"
  fi
}

main "$@"
