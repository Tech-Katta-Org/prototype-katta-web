#!/usr/bin/env bash
# CI (render-videos.yml): render one lesson as a stand-in voice draft and package it for video.katta.cc into OUT
# (the HLS files plus info.json for ci_upload_one.sh).
#   ci_render_one.sh SRC NAME KIND ORIGIN OUT     SRC: checkout holding tools/video/NAME; KIND: video | reel
# Env: PY (python with kokoro-onnx, soundfile, pillow), KOKORO_MODELS, NODE_PATH (finds playwright).
set -euo pipefail
src=$(cd "$1" && pwd); name="$2"; kind="$3"; origin="$4"; out=$(mkdir -p "$5" && cd "$5" && pwd)
here=$(cd "$(dirname "$0")" && pwd)
d="$src/tools/video/$name"; slug="$name-draft"; mp4="$d/out/$name.mp4"

cd "$d"
echo "::group::voice"
if [ "$kind" = reel ]; then "$PY" ../standin_voice.py . --id reel; else "$PY" ../standin_voice.py .; fi
echo "::endgroup::"
echo "::group::render"
if [ "$kind" = video ]; then
  mkdir -p render/src
  if [ -f render/build_figs.mjs ]; then node render/build_figs.mjs
  else f=$(ls "$src"/frontend/site3d-figs/*--"$name".json 2>/dev/null | head -1 || true)
       if [ -n "$f" ]; then cp "$f" render/src/figs.json; else echo "no figures for $name: rendering without them"; echo '{}' > render/src/figs.json; fi
  fi
  node render/prep_data.js
  node render/render.js --all --jobs 3 2>&1 | tee render.log
  if grep -qi "failed chapters" render.log; then echo "some chapters failed"; exit 1; fi
  "$PY" render/compose.py
else
  node render/prep_data.js
  node render/render.js --video --jobs 3
  node render/render.js --cover
  "$PY" render/compose.py
fi
[ -s "$mp4" ] || { echo "no $mp4"; exit 1; }
echo "::endgroup::"
echo "::group::package"
hls="$RUNNER_TEMP/hls-$slug"; rm -rf "$hls"
if [ "$kind" = reel ]; then  # 9:16: scale by width, so the renditions are 1080x1920 ... 360x640
  sed -E 's/scale=-2:(1080|720|480|360)/scale=\1:-2/g' "$here/package.sh" > "$RUNNER_TEMP/package-vertical.sh"
  bash "$RUNNER_TEMP/package-vertical.sh" "$mp4" "$hls"
else bash "$here/package.sh" "$mp4" "$hls"; fi
echo "::endgroup::"
title=$(python3 -c "import json,re,sys;t=json.load(open(sys.argv[1]))['title'];print(re.sub(r'\s*\((Instagram reel|reel)[^)]*\)\s*$','',t))" scenes.json)
len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$mp4" | awk '{s=int($1+0.5);printf "%d:%02d",s/60,s%60}')
# what the upload job needs, beside the packaged stream
mkdir -p "$out"; cp -R "$hls"/. "$out/"
python3 -c "import json,sys;json.dump(dict(zip(['slug','title','kind','origin','length'],sys.argv[1:])),open(sys.argv[6],'w'))" "$slug" "$title" "$kind" "$origin" "$len" "$out/info.json"
echo "$slug rendered ($len) and packaged into $out"
