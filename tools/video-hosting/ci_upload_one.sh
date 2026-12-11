#!/usr/bin/env bash
# CI (render-videos.yml): upload one packaged draft (ci_render_one.sh's OUT) to video.katta.cc and check it plays.
#   ci_upload_one.sh DIR      Env: UPLOAD_KEY (x-upload-key; the Worker holds its SHA-256 as UPLOAD_KEY_SHA256)
set -euo pipefail
dir=$(cd "$1" && pwd); here=$(cd "$(dirname "$0")" && pwd); base=https://video.katta.cc
[ -n "${UPLOAD_KEY:-}" ] || { echo "::error::The repository secret VIDEO_UPLOAD_KEY is not set"; exit 1; }
echo "::notice title=Upload key::UPLOAD_KEY_SHA256 for the katta-video Worker: $(printf %s "$UPLOAD_KEY" | sha256sum | cut -d' ' -f1)"
# wait until the Worker accepts the key: a PUT to a bad path answers 403 for a wrong key, 400 for a right one (nothing is written)
for i in $(seq 1 120); do
  code=$(curl -s -o /dev/null -w '%{http_code}' -X PUT -H "x-upload-key: $UPLOAD_KEY" --data-binary x "$base/_upload/check")
  [ "$code" = 400 ] && break
  [ "$i" = 1 ] && echo "the Worker doesn't accept the key yet ($code): waiting for its hash to be set"
  sleep 30
done
[ "$code" = 400 ] || { echo "::error::the Worker still refuses the upload key after an hour"; exit 1; }
IFS=$'\t' read -r slug title kind origin length < <(python3 -c "import json,sys;i=json.load(open(sys.argv[1]));print('\t'.join(i[k] for k in ['slug','title','kind','origin','length']))" "$dir/info.json")
node "$here/upload_draft.mjs" "$dir" "$slug" "$title" "$kind" "$origin" "$length"
for p in "watch/$slug" "v/$slug/master.m3u8" "v/$slug/r0.m3u8" "v/$slug/r0_0000.ts" "v/$slug/poster.jpg"; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "$base/$p"); [ "$code" = 200 ] || { echo "::error::$p gave $code"; exit 1; }
done
for i in $(seq 1 8); do curl -s "$base/" | grep -q "/watch/$slug" && break; sleep 15; done
if curl -s "$base/" | grep -q "/watch/$slug"; then msg="plays and is in the library"; else msg="plays; the library list hasn't shown it yet"; fi
echo "::notice title=$slug::$msg ($length) $base/watch/$slug"
echo "### $slug: $msg ($length) $base/watch/$slug" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
