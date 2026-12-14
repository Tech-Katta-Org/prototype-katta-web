#!/usr/bin/env bash
# Print a markdown performance report for every media on the Tech Katta Instagram account.
#
# Usage: ig_insights.sh [--save]
#   (no flags)  fetch followers + per-media insights and print the markdown report
#   --save      also append the report to the PRIVATE R2 object
#               katta-videos/notes/instagram-insights.md (GET existing, concatenate, PUT back)
#
# The numbers are account analytics: they go to stdout and to that private R2 object only,
# never into a git repo. The bucket's Worker serves only videos/<slug>/, so notes/ is not public.
#
# Auth: none is handled here. The agent network proxy injects the Instagram token for
# graph.facebook.com and the Cloudflare credential for api.cloudflare.com.

# -e/-u/pipefail so a failed fetch can never be saved as a half-empty report.
set -euo pipefail

# The Tech Katta IG business account; its media list is the scope of the report.
readonly IG_USER_ID="17841476592372027"
# Pinned Graph API version so Meta renaming/removing metrics can't change results silently.
readonly GRAPH="https://graph.facebook.com/v23.0"
# Private bucket and key for the running report; the Worker never serves notes/.
readonly R2_BUCKET="katta-videos"
readonly R2_KEY="notes/instagram-insights.md"
# Page size for the media list; one page covers this small account.
readonly PAGE_LIMIT=50
# Metrics asked for every media. Verified accepted on v23.0 (2026-12-14). Meta renames
# these between versions (e.g. "impressions" is gone for reels, "views" replaced it), so
# fetch_insights drops any metric Meta rejects and notes it in the report instead of failing.
readonly METRICS_BASE="views,reach,saved,shares,likes,comments,total_interactions"
# Reels-only metric: other media types reject it, so it is added only for REELS.
readonly METRIC_REELS_EXTRA="ig_reels_avg_watch_time"
# Retry budget for the drop-the-rejected-metric loop; more than the metric count never helps.
readonly MAX_METRIC_RETRIES=8

SAVE=0
WORK=""

# One-line failure exit so every error is clear and goes to stderr with a nonzero code.
die() { echo "ERROR: $*" >&2; exit 1; }

# Short usage text, shown on bad arguments.
usage() { echo "Usage: $0 [--save]" >&2; exit 2; }

# Temp files (raw insights, the existing R2 note) must not leak into the repo or outlive the run.
cleanup() { [ -n "$WORK" ] && rm -rf "$WORK"; return 0; }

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

# Print Meta's error message for a Graph response, or nothing if it is not an error.
# Never prints request headers, so nothing secret can leak through it.
graph_error() {
  python3 -I -c '
import json, sys
raw = sys.argv[1]
try:
    d = json.loads(raw)
except Exception:
    print("non-JSON response from Graph API: " + raw[:300]); sys.exit(0)
if isinstance(d, dict) and "error" in d:
    e = d["error"]
    print("Graph API error %s: %s" % (e.get("code"), e.get("message")))
' "$1"
}

# GET against the Graph API; the proxy adds the token. $1 = path (+query).
graph_get() {
  local out err
  out="$(curl -sS -g --max-time 60 "$GRAPH/$1")" || die "curl failed for GET $1"
  err="$(graph_error "$out")"
  [ -z "$err" ] || die "GET $1 failed: $err"
  printf '%s' "$out"
}

# Follow Graph cursor paging so no media is silently missed on page 2+. Prints every
# page's "data" array merged into one JSON array. Cursors come from paging.cursors.after
# because paging.next points at a different API version. $1 = path with query (no after=).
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

# Given the current metric list and Meta's error text, print the list without the metric
# Meta rejected. Prints the list unchanged if the message names none (caller then gives up),
# so a bad message can never loop forever. Handles the two message shapes seen on v23.0:
#   "metric[2] must be one of the following values: ..."  -> drop by index (the message
#                                                            lists all VALID names, so matching
#                                                            names in it would drop everything)
#   "does not support the impressions metric for this media product type" -> drop by name
# $1 = comma-separated metrics, $2 = error message.
drop_rejected_metric() {
  python3 -I -c '
import re, sys
metrics, msg = sys.argv[1].split(","), sys.argv[2]
m = re.search(r"metric\[(\d+)\] must be one of", msg)
if m and int(m.group(1)) < len(metrics):
    del metrics[int(m.group(1))]
else:
    m = re.search(r"support the (\w+) metric", msg)
    if m and m.group(1) in metrics:
        metrics.remove(m.group(1))
print(",".join(metrics))
' "$1" "$2"
}

# Fetch insights for one media into $WORK/<id>.json as {"values": {metric: n}, "dropped": [...]}.
# Rejected metrics are dropped one by one (see METRICS_BASE) so one renamed metric costs a
# column, not the whole report. $1 = media id, $2 = media_product_type.
fetch_insights() {
  local id="$1" ptype="$2" metrics="$METRICS_BASE" out err newm i
  local dropped=()
  [ "$ptype" = "REELS" ] && metrics="$metrics,$METRIC_REELS_EXTRA"
  out="{}"
  for ((i = 0; i <= MAX_METRIC_RETRIES; i++)); do
    out="$(curl -sS -g --max-time 60 "$GRAPH/$id/insights?metric=$metrics")" || die "curl failed for insights of $id"
    err="$(graph_error "$out")"
    [ -n "$err" ] || break
    newm="$(drop_rejected_metric "$metrics" "$err")"
    if [ "$newm" = "$metrics" ] || [ -z "$newm" ]; then
      echo "WARN: insights for $id unavailable: $err" >&2
      out="{}"; break
    fi
    # Say which metric went and why, so a Meta rename is visible in the logs and the report.
    echo "WARN: $id: dropped a rejected metric (${err:0:160})" >&2
    dropped+=("$(python3 -I -c 'import sys;a=set(sys.argv[1].split(","));b=set(sys.argv[2].split(","));print(",".join(sorted(a-b)))' "$metrics" "$newm")")
    metrics="$newm"
    out="{}"
  done
  python3 -I -c '
import json, sys
raw, dropped = json.loads(sys.argv[1]), [d for d in sys.argv[2:] if d]
vals = {}
for item in raw.get("data", []):
    # Lifetime metrics come as values[0].value; some newer ones as total_value.value.
    if item.get("values"):
        vals[item["name"]] = item["values"][0].get("value")
    elif "total_value" in item:
        vals[item["name"]] = item["total_value"].get("value")
print(json.dumps({"values": vals, "dropped": dropped}))
' "$out" "${dropped[@]+"${dropped[@]}"}" > "$WORK/$id.json"
}

# Resolve the Cloudflare account id from env, else from a file, else the API. It is never
# echoed: it only lives in request URLs, and curl -sS does not print URLs on errors.
load_account_id() {
  if [ -n "${CF_ACCOUNT_ID:-}" ]; then
    ACCOUNT="$CF_ACCOUNT_ID"
  elif [ -n "${CF_ACCOUNT_FILE:-}" ] && [ -r "$CF_ACCOUNT_FILE" ]; then
    ACCOUNT="$(tr -d '[:space:]' < "$CF_ACCOUNT_FILE")"
  else
    # Fresh containers have no env or scratch file, so ask the API (the proxy authenticates
    # it); the token sees exactly one account.
    ACCOUNT="$(curl -sS https://api.cloudflare.com/client/v4/accounts | python3 -I -c 'import json,sys;r=json.load(sys.stdin)["result"];print(r[0]["id"] if len(r)==1 else "")')"
  fi
  [ -n "$ACCOUNT" ] || die "Cloudflare account id is empty"
}

# Build the markdown report on stdout from the media list, per-media insights and account info.
# $1 = media JSON, $2 = account JSON, $3 = date (UTC, YYYY-MM-DD).
render_report() {
  python3 -I - "$1" "$2" "$3" "$WORK" "$METRICS_BASE,$METRIC_REELS_EXTRA" <<'PY'
import json, os, sys
media, acct, day, work, metrics = json.loads(sys.argv[1]), json.loads(sys.argv[2]), sys.argv[3], sys.argv[4], sys.argv[5].split(",")

# Columns: the full metric list, minus any metric dropped for EVERY media (an all-"-" column is noise).
per = {m["id"]: json.load(open(os.path.join(work, m["id"] + ".json"))) for m in media}
cols = [c for c in metrics if any(c in p["values"] for p in per.values())] or metrics
dropped = sorted({d for p in per.values() for g in p["dropped"] for d in g.split(",")})

def cell(name, v):
    if v is None:
        return "-"
    # Meta reports average watch time in milliseconds; seconds are what a human reads.
    if name == "ig_reels_avg_watch_time":
        return "%.1f s" % (v / 1000.0)
    return str(v)

print("## Instagram insights, %s (UTC)\n" % day)
print("Followers: %s | Media: %s\n" % (acct.get("followers_count", "?"), acct.get("media_count", "?")))
print("| Permalink | Posted (UTC) | " + " | ".join(cols) + " |")
print("|---|---|" + "---|" * len(cols))
for m in sorted(media, key=lambda m: m.get("timestamp", ""), reverse=True):
    v = per[m["id"]]["values"]
    print("| %s | %s | %s |" % (m.get("permalink", m["id"]), m.get("timestamp", "")[:16].replace("T", " "),
                               " | ".join(cell(c, v.get(c)) for c in cols)))
if dropped:
    print("\nNote: Meta rejected these metrics on v23.0 and they were skipped: %s." % ", ".join(dropped))
print("\nAvg watch time is for reels only; '-' = not reported for that media.")
PY
}

# Append the report to the private R2 note: GET existing (404 = first run), concatenate, PUT
# back as text/markdown. R2's API has no append, so read-modify-write; a failed GET must
# abort rather than PUT, or one transient error would overwrite the whole history.
# $1 = local file holding the new report.
save_report() {
  local url code
  load_account_id
  url="https://api.cloudflare.com/client/v4/accounts/$ACCOUNT/r2/buckets/$R2_BUCKET/objects/$R2_KEY"

  code="$(curl -sS --max-time 60 -o "$WORK/existing.md" -w '%{http_code}' "$url")" || die "curl failed reading existing $R2_KEY"
  case "$code" in
    200) ;;
    404) : > "$WORK/existing.md" ;;
    *) die "reading existing $R2_KEY returned HTTP $code; not overwriting" ;;
  esac

  # Existing text, a blank line if it did not end in one, then the new report; python so
  # the newline logic is exact regardless of how the old object ended.
  python3 -I - "$WORK/existing.md" "$1" "$WORK/combined.md" <<'PY'
import sys
old = open(sys.argv[1], encoding="utf-8").read()
new = open(sys.argv[2], encoding="utf-8").read()
if old and not old.endswith("\n"):
    old += "\n"
if old:
    old += "\n"
open(sys.argv[3], "w", encoding="utf-8").write(old + new)
PY

  local out
  out="$(curl -sS --max-time 120 -X PUT -H "Content-Type: text/markdown" --data-binary "@$WORK/combined.md" "$url")" \
    || die "curl failed writing $R2_KEY"
  case "$out" in
    *'"success":true'*|*'"success": true'*) echo "saved: appended to r2://$R2_BUCKET/$R2_KEY (was HTTP $code)" >&2 ;;
    *) die "R2 write of $R2_KEY did not return success:true: ${out:0:300}" ;;
  esac
}

main() {
  while [ $# -gt 0 ]; do
    case "$1" in
      --save) SAVE=1 ;;
      *) usage ;;
    esac
    shift
  done
  command -v curl >/dev/null || die "curl is required"

  WORK="$(mktemp -d)"
  trap cleanup EXIT

  local media_json acct_json id ptype
  acct_json="$(graph_get "$IG_USER_ID?fields=followers_count,media_count")"
  media_json="$(graph_get_all "$IG_USER_ID/media?fields=id,permalink,timestamp,media_product_type&limit=$PAGE_LIMIT")"

  # One insights call per media (the API has no batch form for it); tab-separated so the
  # loop needs no JSON parsing per row.
  while IFS=$'\t' read -r id ptype; do
    [ -n "$id" ] || continue
    fetch_insights "$id" "$ptype"
  done < <(python3 -I -c '
import json, sys
for m in json.loads(sys.argv[1]):
    print(m["id"] + "\t" + m.get("media_product_type", ""))
' "$media_json")

  render_report "$media_json" "$acct_json" "$(date -u +%Y-%m-%d)" > "$WORK/report.md"
  cat "$WORK/report.md"

  if [ "$SAVE" = 1 ]; then save_report "$WORK/report.md"; fi
}

main "$@"
