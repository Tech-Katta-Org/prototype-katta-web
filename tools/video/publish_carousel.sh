#!/usr/bin/env bash
# Publish an Instagram CAROUSEL (a swipeable set of images) to the Tech Katta account.
#
# Usage: publish_carousel.sh <carousel-dir> [--dry-run] [--publish]
#   (no flags)  same as --dry-run: parse POST.md, check the slides, print the plan. No network calls at all.
#   --dry-run   the same, said explicitly
#   --publish   the real run: upload the slides to R2, create one child container per slide, wait for FINISHED,
#               create the CAROUSEL container, wait, media_publish, post the first comment, log to PUBLISHED.md
#
# <carousel-dir> holds slides/NN.png (2 to 10 images, one size) and POST.md (same format as the reels' POST.md).
# The carousel is named after the directory, e.g. carousels/request-travels -> request-travels.
#
# Auth: none is handled here. The agent network proxy injects the Cloudflare and Instagram credentials for
# api.cloudflare.com and graph.facebook.com, so no token ever appears in this script, its args or its logs.
# Modelled on publish_instagram.sh (same conventions, same helpers); read that one first.

# -e/-u/pipefail so a failed step can never fall through to a later publish step.
set -euo pipefail

# Where PUBLISHED.md lives, independent of the caller's cwd.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# The Tech Katta IG business account; every container and publish call is scoped to it.
readonly IG_USER_ID="17841476592372027"
# Pinned Graph API version (same as the reel script) so Meta's default-version changes can't alter behaviour silently.
readonly GRAPH="https://graph.facebook.com/v23.0"
# R2 bucket holding everything we post; Instagram must fetch each image from a public URL.
readonly R2_BUCKET="katta-social"
# Public r2.dev root of that bucket (the reel script appends /reels; carousels live under /carousels). This session's
# network cannot fetch it, but Meta's servers can, which is all Instagram needs.
readonly PUBLIC_ROOT="https://pub-72de9473f6884e22aa896a4ca624b9f8.r2.dev"
# Poll budget: images process fast, but the parent can take a while; 30 x 10 s = the same 5 min cap as the reel script.
readonly POLL_INTERVAL=10
readonly POLL_MAX=30
# Instagram's carousel limits: 2 to 10 items. Checked up front so we never create orphan child containers.
readonly MIN_SLIDES=2
readonly MAX_SLIDES=10
# Instagram accepts feed images between 4:5 (0.8) and 1.91:1 and rejects files over 8 MB; checked up front for the same reason.
readonly MIN_RATIO="0.8"
readonly MAX_RATIO="1.91"
readonly MAX_BYTES=$((8 * 1024 * 1024))
# Published-posts log, append-only (shared with the reels) so there is one record of what went out and when.
readonly PUBLISHED_LOG="$SCRIPT_DIR/PUBLISHED.md"

DRY_RUN=0
DO_PUBLISH=0
# Set to 1 by any non-fatal failure (the first comment) so the script finishes the remaining steps but still
# exits non-zero at the very end.
LATE_FAILURE=0
CAROUSEL_DIR=""
TMP=""
SLIDES=()
CHILD_IDS=()

# One-line failure exit so every error is clear and goes to stderr with a nonzero code.
die() { echo "ERROR: $*" >&2; exit 1; }

# Short usage text, shown on bad arguments.
usage() { echo "Usage: $0 <carousel-dir> [--dry-run] [--publish]" >&2; exit 2; }

# Non-fatal problem: say so on stderr and remember it for the final exit code, so a secondary
# step failing can never mask or undo a post that already went out.
warn_late() { echo "WARN: $*" >&2; LATE_FAILURE=1; }

# Temp files (JPEG conversions, parsed text) must not leak into the repo or outlive the run.
cleanup() { [ -n "$TMP" ] && rm -rf "$TMP"; return 0; }

# Parse the CLI. Publishing is opt-in: with no flag we only print the plan, so a stray run can never post.
parse_args() {
  while [ $# -gt 0 ]; do
    case "$1" in
      --dry-run) DRY_RUN=1 ;;
      --publish) DO_PUBLISH=1 ;;
      -h|--help) usage ;;
      -*) usage ;;
      *) [ -z "$CAROUSEL_DIR" ] || usage; CAROUSEL_DIR="$1" ;;
    esac
    shift
  done
  [ -n "$CAROUSEL_DIR" ] || usage
  if [ "$DRY_RUN" = 1 ] && [ "$DO_PUBLISH" = 1 ]; then die "--dry-run and --publish are mutually exclusive"; fi
  # Default is the safe mode: anything that is not an explicit --publish is a dry run.
  if [ "$DO_PUBLISH" = 0 ]; then DRY_RUN=1; fi
  [ -d "$CAROUSEL_DIR" ] || die "carousel dir not found: $CAROUSEL_DIR"
}

# Extract caption and first comment from POST.md with python3 (multi-line fenced block and backtick
# parsing are fragile in pure shell). Same POST.md format as the reels. Writes caption.txt / comment.txt to $TMP.
parse_post() {
  python3 -I - "$POST_MD" "$TMP/caption.txt" "$TMP/comment.txt" <<'PY'
import re, sys
post, cap_out, com_out = sys.argv[1:4]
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

# First comment: the first backticked span on the '- **First comment**' line.
cl = next((l for l in lines if l.startswith("- **First comment**")), None)
if cl is None:
    sys.exit("POST.md has no '- **First comment**' line")
m = re.search(r"`([^`]+)`", cl)
if not m:
    sys.exit("no backticked text on the '- **First comment**' line")

open(cap_out, "w", encoding="utf-8").write(caption)
open(com_out, "w", encoding="utf-8").write(m.group(1).strip())
PY
}

# Validate the slides before any upload: count, one shared size, an aspect ratio Instagram accepts, and file size.
# Reads the PNG header (IHDR) with python3 so no image library is needed. Prints "<w>x<h>" of the set on success.
check_slides() {
  python3 -I - "$MIN_SLIDES" "$MAX_SLIDES" "$MIN_RATIO" "$MAX_RATIO" "$MAX_BYTES" "$@" <<'PY'
import os, struct, sys
lo_n, hi_n, lo_r, hi_r, max_bytes = int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), int(sys.argv[5])
files = sys.argv[6:]
if not lo_n <= len(files) <= hi_n:
    sys.exit("a carousel needs %d to %d slides, found %d" % (lo_n, hi_n, len(files)))
sizes = set()
for f in files:
    with open(f, "rb") as fh:
        head = fh.read(24)
    # A PNG starts with an 8-byte signature, then the IHDR chunk with width and height as big-endian 32-bit ints.
    if head[:8] != b"\x89PNG\r\n\x1a\n" or head[12:16] != b"IHDR":
        sys.exit("not a PNG: " + f)
    w, h = struct.unpack(">II", head[16:24])
    sizes.add((w, h))
    if os.path.getsize(f) > max_bytes:
        sys.exit("over 8 MB: " + f)
# Instagram crops every slide to the first one's ratio, so a mixed set would silently lose edges.
if len(sizes) != 1:
    sys.exit("slides differ in size: " + ", ".join("%dx%d" % s for s in sorted(sizes)))
w, h = sizes.pop()
if not lo_r <= w / h <= hi_r:
    sys.exit("aspect ratio %.2f is outside Instagram's %.2f to %.2f" % (w / h, lo_r, hi_r))
print("%dx%d" % (w, h))
PY
}

# Resolve the Cloudflare account id from env, else from a file, else from the API. It is never echoed:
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
# Objects are only ever PUT, never deleted: the owner keeps every posted image.
# $1 = local file, $2 = object key, $3 = content-type.
r2_put() {
  local out
  out="$(curl -sS --max-time 300 -X PUT -H "Content-Type: $3" --data-binary "@$1" \
    "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT/r2/buckets/$R2_BUCKET/objects/$2")" \
    || die "curl failed uploading $2"
  case "$out" in
    *'"success":true'*|*'"success": true'*) echo "uploaded $2" ;;
    *) die "R2 upload of $2 did not return success:true: ${out:0:300}" ;;
  esac
}

# Stop before creating anything if the rolling 24 h publishing quota is spent, since a
# container created over quota would only fail later at publish time. A carousel counts as one post.
check_quota() {
  local out usage total
  out="$(graph_get "$IG_USER_ID/content_publishing_limit?fields=quota_usage,config")"
  usage="$(json_get "$out" data.0.quota_usage)"
  total="$(json_get "$out" data.0.config.quota_total)"
  [ -n "$usage" ] || die "could not read quota_usage from: ${out:0:300}"
  echo "publishing quota used (24 h): $usage / ${total:-?}"
  if [ -n "$total" ] && [ "$usage" -ge "$total" ]; then die "24 h publishing quota is used up"; fi
}

# Poll a container until Instagram finishes processing it. ERROR/EXPIRED are terminal, so fail at once;
# otherwise give up after the 5 min budget. $1 = container id, $2 = label for the log line.
wait_container() {
  local cid="$1" label="$2" out code i
  for ((i = 1; i <= POLL_MAX; i++)); do
    out="$(graph_get "$cid?fields=status_code,status")" || die "polling $label ($cid) failed"
    code="$(json_get "$out" status_code)"
    echo "$label status [$i/$POLL_MAX]: ${code:-unknown}"
    case "$code" in
      FINISHED) return 0 ;;
      ERROR|EXPIRED) die "$label ended as $code: $(json_get "$out" status)" ;;
    esac
    sleep "$POLL_INTERVAL"
  done
  die "$label ($cid) not FINISHED after $((POLL_INTERVAL * POLL_MAX)) s"
}

# Append one line to PUBLISHED.md (header on first use), in the reels' column format. Only date/slug/permalink/
# media id: no secrets, so the log is safe to commit. The slug column reads "<name>-carousel" to tell it from a reel.
log_published() {
  if [ ! -f "$PUBLISHED_LOG" ]; then
    printf '# Published reels\n\n| Date (UTC) | Reel | Permalink | Media id |\n|---|---|---|---|\n' > "$PUBLISHED_LOG"
  fi
  printf '| %s | %s-carousel | %s | %s |\n' "$(date -u +%Y-%m-%d)" "$NAME" "$1" "$2" >> "$PUBLISHED_LOG"
}

# Upload every slide twice: the PNG (the sharp original, kept as the owner's record under the documented key) and a
# near-lossless JPEG, which is what Instagram's Graph API officially accepts for carousel images (PNG can be rejected).
# Needs ffmpeg for the conversion. Fills JPEG_URLS in slide order, so child containers match the swipe order.
upload_slides() {
  local f n key
  JPEG_URLS=()
  for f in "${SLIDES[@]}"; do
    n="$(basename "$f" .png)"
    key="carousels/$NAME/$n"
    # -q:v 2 keeps the JPEG near-lossless so text stays crisp on a phone.
    ffmpeg -v error -y -i "$f" -q:v 2 "$TMP/$n.jpg" || die "JPEG conversion failed for $f"
    r2_put "$f" "$key.png" "image/png"
    r2_put "$TMP/$n.jpg" "$key.jpg" "image/jpeg"
    JPEG_URLS+=("$PUBLIC_ROOT/$key.jpg")
  done
}

# One child container per slide, created in swipe order, each polled to FINISHED before the parent is built
# (the parent fails if any child is still IN_PROGRESS). Fills CHILD_IDS in the same order.
create_children() {
  local i url out cid
  CHILD_IDS=()
  for i in "${!JPEG_URLS[@]}"; do
    url="${JPEG_URLS[$i]}"
    out="$(graph_post "$IG_USER_ID/media" "image_url=$url" "is_carousel_item=true")"
    cid="$(json_get "$out" id)"
    [ -n "$cid" ] || die "child container for slide $((i + 1)) returned no id: ${out:0:300}"
    echo "child $((i + 1))/${#JPEG_URLS[@]} created: $cid"
    CHILD_IDS+=("$cid")
  done
  for i in "${!CHILD_IDS[@]}"; do
    wait_container "${CHILD_IDS[$i]}" "slide $((i + 1))"
  done
}

# The parent CAROUSEL container: children is the comma-joined id list in swipe order; the caption lives here.
create_parent() {
  local out children
  children="$(IFS=,; echo "${CHILD_IDS[*]}")"
  out="$(graph_post "$IG_USER_ID/media" "media_type=CAROUSEL" "children=$children" "caption=$CAPTION")"
  PARENT="$(json_get "$out" id)"
  [ -n "$PARENT" ] || die "carousel container creation returned no id: ${out:0:300}"
  echo "carousel container created: $PARENT"
  wait_container "$PARENT" "carousel"
}

# The irreversible part, only reached with --publish: publish, read back the permalink, post the first comment,
# log. The log is written before a comment failure is reported, so a live post is never left unrecorded.
publish_and_comment() {
  local out media info permalink comment_ok=1
  out="$(graph_post "$IG_USER_ID/media_publish" "creation_id=$PARENT")"
  media="$(json_get "$out" id)"
  [ -n "$media" ] || die "media_publish returned no id: ${out:0:300}"
  info="$(graph_get "$media?fields=permalink,media_product_type,timestamp")"
  permalink="$(json_get "$info" permalink)"
  echo "published: $permalink (media id $media, type $(json_get "$info" media_product_type))"
  graph_post "$media/comments" "message=$COMMENT" >/dev/null || comment_ok=0
  log_published "$permalink" "$media"
  if [ "$comment_ok" = 1 ]; then
    echo "first comment posted; logged to $PUBLISHED_LOG"
  else
    warn_late "post is live but the first comment failed; post it manually"
  fi
}

main() {
  parse_args "$@"
  CAROUSEL_DIR="${CAROUSEL_DIR%/}"
  NAME="$(basename "$(cd "$CAROUSEL_DIR" && pwd)")"
  POST_MD="$CAROUSEL_DIR/POST.md"

  # Validate every input up front so we fail before any upload. The glob is NN.png only, in name (= swipe) order.
  [ -f "$POST_MD" ] || die "missing $POST_MD"
  local f
  for f in "$CAROUSEL_DIR"/slides/[0-9][0-9].png; do [ -f "$f" ] && SLIDES+=("$f"); done
  [ "${#SLIDES[@]}" -gt 0 ] || die "no slides found in $CAROUSEL_DIR/slides (expected NN.png)"
  local size
  size="$(check_slides "${SLIDES[@]}")" || die "slide check failed"

  TMP="$(mktemp -d)"
  trap cleanup EXIT
  parse_post || die "could not parse $POST_MD"
  CAPTION="$(cat "$TMP/caption.txt")"
  COMMENT="$(cat "$TMP/comment.txt")"

  if [ "$DRY_RUN" = 1 ]; then
    echo "carousel: $NAME ($size, ${#SLIDES[@]} slides)"
    local i=0 n
    for f in "${SLIDES[@]}"; do
      i=$((i + 1)); n="$(basename "$f" .png)"
      echo "slide $i: $f -> R2 carousels/$NAME/$n.png (+ $n.jpg for Instagram) -> $PUBLIC_ROOT/carousels/$NAME/$n.jpg"
    done
    echo "--- caption ---"; printf '%s\n' "$CAPTION"
    echo "--- first comment ---"; printf '%s\n' "$COMMENT"
    echo "--- plan with --publish ---"
    echo "1. check the 24 h publishing quota (content_publishing_limit)"
    echo "2. upload ${#SLIDES[@]} PNG + ${#SLIDES[@]} JPEG files to R2 bucket $R2_BUCKET"
    echo "3. create ${#SLIDES[@]} child containers (image_url, is_carousel_item=true), poll each to FINISHED"
    echo "4. create the parent container (media_type=CAROUSEL, children=<ids>, caption), poll to FINISHED"
    echo "5. media_publish, then post the first comment"
    echo "6. append a row to $PUBLISHED_LOG"
    echo "(dry run: no network calls, nothing published; use --publish to post)"
    return 0
  fi

  command -v ffmpeg >/dev/null || die "ffmpeg is required to convert the slides to JPEG"
  command -v curl >/dev/null || die "curl is required"
  load_account_id

  # Quota first: it is a read, and it stops us before uploading anything we could not publish.
  check_quota
  upload_slides
  create_children
  create_parent
  publish_and_comment
  # Deferred non-zero exit: every step that could run has run, and the failure is not hidden.
  [ "$LATE_FAILURE" = 0 ] || exit 1
}

main "$@"
