#!/usr/bin/env bash
# Package one rendered reel as vertical HLS and put it in the katta-videos R2 bucket that video.katta.cc serves.
#   upload_r2.sh REEL_DIR SLUG "TITLE"
# Uses the Cloudflare API through the session proxy (it injects the credential), so no key is ever in this script.
set -euo pipefail
dir=$1; slug=$2; title=$3; here=$(cd "$(dirname "$0")" && pwd)
repo=/home/user/prototype-katta-web; A=${CF_ACCOUNT_ID:-$(curl -sS https://api.cloudflare.com/client/v4/accounts | python3 -c "import json,sys;print(json.load(sys.stdin)[\"result\"][0][\"id\"])")}  # looked up through the proxy so fresh containers need no stored id
mp4=$(ls "$dir"/out/*-reel.mp4 | head -1); hls=$(mktemp -d)
# reels are 9:16: scale renditions by width (same change ci_render_one.sh makes for reels)
sed -E 's/scale=-2:(1080|720|480|360)/scale=\1:-2/g' "$repo/tools/video-hosting/package.sh" > "$hls.pkg.sh"
bash "$hls.pkg.sh" "$mp4" "$hls/p" >/dev/null
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$mp4"); len=$(python3 -c "d=round($d);print(f'{d//60}:{d%60:02d}')")
B="https://api.cloudflare.com/client/v4/accounts/$A/r2/buckets/katta-videos/objects/videos/$slug"
# a re-cut can have fewer segments than the old draft: delete every old object first so no stale file stays
old=$(curl -s "https://api.cloudflare.com/client/v4/accounts/$A/r2/buckets/katta-videos/objects?prefix=videos/$slug/&per_page=1000" | python3 -c "import json,sys;print(' '.join(o['key'].split('/')[-1] for o in json.load(sys.stdin)['result']))")
for k in $old; do curl -s -X DELETE "$B/$k" >/dev/null; done
put() { # content type matters: the Worker passes R2's httpMetadata through to the player
  curl -sf -X PUT -H "Content-Type: $2" --data-binary @"$1" "$B/$(basename "$1")" >/dev/null || { echo "upload failed: $1"; exit 1; }; }
for f in "$hls"/p/*; do case $f in *.m3u8) t=application/vnd.apple.mpegurl;; *.ts) t=video/mp2t;; *.jpg) t=image/jpeg;; *.vtt) t=text/vtt;; *) continue;; esac; put "$f" $t; done
# meta.json last, so the library only lists the reel once every file is there (same order as upload_draft.mjs)
python3 -c "import json,sys;json.dump(dict(title=sys.argv[1],access='free',kind='reel',draft=True,voice=__import__('os').environ.get('VOICE','stand-in'),source='claude/lucid-dijkstra-3kmrzh',length=sys.argv[2],uploaded='2026-12-14'),open(sys.argv[3],'w'))" "$title" "$len" "$hls/meta.json"
put "$hls/meta.json" application/json
echo "https://video.katta.cc/watch/$slug ($len)"
