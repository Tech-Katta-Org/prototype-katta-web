#!/usr/bin/env bash
# One-time setup for standin_voice.py: a Python venv with Kokoro, and its two model files (~355 MB) in
# tools/video/models/ (git-ignored). The models come from the kokoro-onnx GitHub release, because cloud sessions
# can't reach the usual model host. Needs python3, ffmpeg and network access to github.com.
#   bash tools/video/setup_standin.sh [venv dir]      default venv: tools/video/.venv
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
VENV="${1:-$HERE/.venv}"
command -v ffmpeg >/dev/null || { echo "ffmpeg is missing: install it first (apt-get install -y ffmpeg)"; exit 1; }
# a venv whose pip is missing (python3-venv wasn't installed the first time) is broken: make it again
if ! "$VENV/bin/python" -m pip --version >/dev/null 2>&1; then
  if [ -f "$VENV/pyvenv.cfg" ]; then rm -rf "$VENV"         # a venv without pip: make it again
  elif [ -e "$VENV" ] && [ -n "$(ls -A "$VENV")" ]; then echo "$VENV exists and is not a venv: pass another path"; exit 1
  fi
  python3 -m venv "$VENV"
fi
"$VENV/bin/python" -m pip install -q kokoro-onnx==0.6.1 soundfile
mkdir -p "$HERE/models"
# exact sizes of the release files: a partial or wrong download is fetched again
for fs in kokoro-v1.0.onnx:325532387 voices-v1.0.bin:28214398; do
  f="${fs%%:*}"; size="${fs##*:}"; dst="$HERE/models/$f"
  [ -f "$dst" ] && [ "$(wc -c < "$dst" | tr -d ' ')" = "$size" ] && continue
  curl -fL --retry 3 -o "$dst.part" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
  [ "$(wc -c < "$dst.part" | tr -d ' ')" = "$size" ] || { echo "$f: wrong size after download"; rm -f "$dst.part"; exit 1; }
  mv "$dst.part" "$dst"
done
echo "Ready. Run: $VENV/bin/python $HERE/standin_voice.py <video folder> [--id reel]"
