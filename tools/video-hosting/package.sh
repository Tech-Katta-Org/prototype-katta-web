#!/usr/bin/env bash
# Cut a finished video into an HLS stream for video.katta.cc (README.md):
#   bash tools/video-hosting/package.sh <video.mp4> <out-dir>
# Writes <out-dir>/master.m3u8, four renditions (1080p, 720p, 480p, 360p; 6-second segments) and poster.jpg, and
# captions.vtt from the captions beside the video (<video>.srt, as the render writes them), when there are any.
# Stand-in drafts are packaged too, under <slug>-draft (owner, 2026-12-09), so the real-voice cut later takes the clean slug.
# For the 16:9, 1080p article videos with sound. Reels (9:16) are not hosted here.
set -euo pipefail
in="${1:?usage: package.sh <video.mp4> <out-dir>}"; out="${2:?usage: package.sh <video.mp4> <out-dir>}"
[ -f "$in" ] || { echo "no such file: $in" >&2; exit 1; }
mkdir -p "$out"
# a leftover segment from an older cut would be uploaded with the new one
[ -z "$(ls -A "$out")" ] || { echo "$out is not empty: use a new folder" >&2; exit 1; }
# diagrams and text compress well: these rates are kept modest, and capped so a busy scene can't spike
ffmpeg -hide_banner -loglevel error -y -i "$in" \
  -filter_complex "[0:v]split=4[a][b][c][d];[a]scale=-2:1080[v0];[b]scale=-2:720[v1];[c]scale=-2:480[v2];[d]scale=-2:360[v3]" \
  -map "[v0]" -map "[v1]" -map "[v2]" -map "[v3]" -map 0:a -map 0:a -map 0:a -map 0:a \
  -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -sc_threshold 0 -force_key_frames "expr:gte(t,n_forced*6)" \
  -b:v:0 3000k -maxrate:v:0 3600k -bufsize:v:0 6000k \
  -b:v:1 1600k -maxrate:v:1 1900k -bufsize:v:1 3200k \
  -b:v:2 800k  -maxrate:v:2 950k  -bufsize:v:2 1600k \
  -b:v:3 450k  -maxrate:v:3 550k  -bufsize:v:3 900k \
  -c:a aac -b:a 128k -ac 2 \
  -f hls -hls_time 6 -hls_playlist_type vod -hls_flags independent_segments \
  -hls_segment_filename "$out/r%v_%04d.ts" -master_pl_name master.m3u8 \
  -var_stream_map "v:0,a:0 v:1,a:1 v:2,a:2 v:3,a:3" "$out/r%v.m3u8"
# the poster: a frame a few seconds in (past any fade from black)
ffmpeg -hide_banner -loglevel error -y -ss 3 -i "$in" -frames:v 1 -vf scale=-2:720 -q:v 3 "$out/poster.jpg" || true
[ -s "$out/poster.jpg" ] || ffmpeg -hide_banner -loglevel error -y -i "$in" -frames:v 1 -vf scale=-2:720 -q:v 3 "$out/poster.jpg"
# the captions: the render's .srt beside the video, as WebVTT for the player
srt="${in%.*}.srt"
[ -f "$srt" ] && ffmpeg -hide_banner -loglevel error -y -i "$srt" "$out/captions.vtt"
echo "packaged: $(ls "$out" | wc -l) files, $(du -sh "$out" | cut -f1) in $out"
