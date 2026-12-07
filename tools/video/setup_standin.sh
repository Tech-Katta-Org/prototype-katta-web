#!/usr/bin/env bash
# One-time setup for standin_voice.py: a Python venv with Kokoro, and its two model files (~355 MB) in
# tools/video/models/ (git-ignored). The models come from the kokoro-onnx GitHub release, because cloud sessions
# can't reach the usual model host. Needs python3, ffmpeg and network access to github.com.
#   bash tools/video/setup_standin.sh [venv dir]      default venv: tools/video/.venv
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
VENV="${1:-$HERE/.venv}"
command -v ffmpeg >/dev/null || { echo "ffmpeg is missing: install it first (apt-get install -y ffmpeg)"; exit 1; }
[ -x "$VENV/bin/python" ] || python3 -m venv "$VENV"
"$VENV/bin/pip" install -q kokoro-onnx==0.6.1 soundfile
mkdir -p "$HERE/models"
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "$HERE/models/$f" ] || curl -fL --retry 3 -o "$HERE/models/$f" \
    "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done
echo "Ready. Run: $VENV/bin/python $HERE/standin_voice.py <video folder> [--id reel]"
