#!/usr/bin/env bash
# Find unanswered comments on the Tech Katta Instagram account and reply to them.
#
# Usage: ig_comments.sh list
#        ig_comments.sh reply <comment-id> "<text>"
#   list   read-only: print a compact table of top-level comments that have no reply from
#          the account itself (our own first comment on each reel is skipped)
#   reply  POST a public reply to one comment (this is visible to everyone)
#
# Auth: none is handled here. The agent network proxy injects the Instagram token for
# graph.facebook.com, so no token ever appears in this script, its args or its logs.

# -e/-u/pipefail so a failed fetch can never be mistaken for "no comments to answer".
set -euo pipefail

# The Tech Katta IG business account; its media list is the scope of every query.
readonly IG_USER_ID="17841476592372027"
# Pinned Graph API version so Meta's default-version changes can't alter behaviour silently.
readonly GRAPH="https://graph.facebook.com/v23.0"
# Our own handle: a comment by it (the first comment) or a reply by it means "handled".
readonly OWN_USERNAME="tech.katta.cc"
# Page size for media and comments; large enough that this small account needs one page,
# small enough to stay under Graph's per-request data limits.
readonly PAGE_LIMIT=50
# Width the comment text is cut to so the table stays on one terminal line.
readonly TEXT_WIDTH=70

# One-line failure exit so every error is clear and goes to stderr with a nonzero code.
die() { echo "ERROR: $*" >&2; exit 1; }

# Short usage text, shown on bad arguments.
usage() { echo "Usage: $0 list | reply <comment-id> \"<text>\"" >&2; exit 2; }

# Read one dotted-path field from a JSON string (python3 per the no-jq rule).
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

# Fail loudly if a Graph response carries an "error" object. Prints only Meta's error
# message/code, never request headers.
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
# -g stops curl treating the {} in field expansions like replies{id} as a URL glob.
graph_get() {
  local out
  out="$(curl -sS -g --max-time 60 "$GRAPH/$1")" || die "curl failed for GET $1"
  graph_check "$out" || die "GET $1 failed"
  printf '%s' "$out"
}

# POST form fields using --form-string so reply text (which may start with @ or <) is
# never interpreted by curl. $1 = path, rest = key=value fields.
graph_post() {
  local path="$1" out; shift
  local args=() f
  for f in "$@"; do args+=(--form-string "$f"); done
  out="$(curl -sS --max-time 60 -X POST "${args[@]}" "$GRAPH/$path")" || die "curl failed for POST $path"
  graph_check "$out" || die "POST $path failed"
  printf '%s' "$out"
}

# Follow Graph cursor paging so no media or comment is silently missed on page 2+.
# Prints every page's "data" array merged into one JSON array. Cursors come from
# paging.cursors.after rather than paging.next, because next points at a different API version.
# $1 = path with query (no after=).
graph_get_all() {
  local after="" out path pages=()
  while :; do
    path="$1"; [ -z "$after" ] || path="$path&after=$after"
    out="$(graph_get "$path")"
    pages+=("$out")
    # Only keep paging while Graph says there is a next page (the cursor alone is always present).
    [ -n "$(json_get "$out" paging.next)" ] || break
    after="$(json_get "$out" paging.cursors.after)"
    [ -n "$after" ] || break
  done
  python3 -I -c '
import json, sys
print(json.dumps([row for page in sys.argv[1:] for row in json.loads(page).get("data", [])]))
' "${pages[@]}"
}

# list: gather comments for each media, then print only the ones nobody on our side answered.
cmd_list() {
  local media_json
  media_json="$(graph_get_all "$IG_USER_ID/media?fields=id,permalink,timestamp,comments_count&limit=$PAGE_LIMIT")"

  # One temp dir so partial results never leak into the repo and are always cleaned up.
  # Global (not local) because the EXIT trap runs after this function's locals are gone.
  comments_dir="$(mktemp -d)"
  trap 'rm -rf "$comments_dir"' EXIT

  # Skip media whose comments_count is 0: saves one request each, and this runs often.
  local ids id
  ids="$(python3 -I -c '
import json, sys
for m in json.loads(sys.argv[1]):
    if int(m.get("comments_count", 0)) > 0:
        print(m["id"])
' "$media_json")"

  for id in $ids; do
    # Replies are requested inline (replies{...}) so one call per media returns the whole tree.
    graph_get_all "$id/comments?fields=id,text,username,timestamp,replies%7Bid,text,username,timestamp%7D&limit=$PAGE_LIMIT" \
      > "$comments_dir/$id.json"
  done

  python3 -I - "$media_json" "$comments_dir" "$OWN_USERNAME" "$TEXT_WIDTH" <<'PY'
import json, os, sys
media = json.loads(sys.argv[1])
cdir, own, width = sys.argv[2], sys.argv[3], int(sys.argv[4])

rows, total = [], 0
for m in media:
    path = os.path.join(cdir, m["id"] + ".json")
    if not os.path.exists(path):
        continue  # comments_count was 0
    for c in json.load(open(path)):
        total += 1
        # Our own top-level comment (the first comment) is not something to answer.
        if c.get("username") == own:
            continue
        replies = (c.get("replies") or {}).get("data", [])
        # Answered = any reply under it was written by the account itself.
        if any(r.get("username") == own for r in replies):
            continue
        text = " ".join(c.get("text", "").split())
        if len(text) > width:
            text = text[: width - 1] + "…"
        rows.append((m["permalink"].rstrip("/").split("/")[-1], c["id"],
                     c.get("username", "?"), c.get("timestamp", "")[:16], text))

print("%d media, %d top-level comments, %d unanswered" % (len(media), total, len(rows)))
if rows:
    hdr = ("media", "comment id", "user", "when (UTC)", "text")
    w = [max(len(str(r[i])) for r in rows + [hdr]) for i in range(4)]
    fmt = "  ".join("%%-%ds" % n for n in w) + "  %s"
    print(fmt % hdr)
    for r in rows:
        print(fmt % r)
PY
}

# reply: post a public reply. Refuses empty text and non-numeric ids so a typo can't hit
# a different endpoint or post a blank reply.
cmd_reply() {
  local cid="${1:-}" text="${2:-}"
  [[ "$cid" =~ ^[0-9]+$ ]] || die "comment id must be numeric, got: ${cid:-<empty>}"
  [ -n "${text//[[:space:]]/}" ] || die "reply text is empty"
  local out reply_id
  out="$(graph_post "$cid/replies" "message=$text")"
  reply_id="$(json_get "$out" id)"
  [ -n "$reply_id" ] || die "reply returned no id: ${out:0:300}"
  echo "replied: reply id $reply_id (to comment $cid)"
}

main() {
  command -v curl >/dev/null || die "curl is required"
  [ $# -ge 1 ] || usage
  case "$1" in
    list) [ $# -eq 1 ] || usage; cmd_list ;;
    reply) [ $# -eq 3 ] || usage; cmd_reply "$2" "$3" ;;
    *) usage ;;
  esac
}

main "$@"
