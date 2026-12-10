#!/usr/bin/env bash
# Cut a finished video into an HLS stream for video.katta.cc (README.md):
#   bash tools/video-hosting/package.sh <video.mp4> <out-dir>
# Writes <out-dir>/master.m3u8, four renditions (6-second segments) and poster.jpg, and captions.vtt from the
# captions beside the video (<video>.srt, as the render writes them), when there are any.
#   16:9 (landscape): 1080p 3 Mbps, 720p 1.6, 480p 0.8, 360p 0.45 (scaled by height).
#   9:16 (portrait reels): 1080, 720, 480 and 360 px wide (scaled by width), the same bitrates.
# A video without an audio stream packages too (silent renders): no audio streams in the playlists.
# Owner's rule (2026-12-10): every video goes up, drafts and stand-in voices included, labelled as such in
# the library (upload.mjs --draft --voice ...). A stand-in draft gets the slug <name>-draft; the real-voice cut
# later gets the clean slug.
set -euo pipefail
in="${1:?usage: package.sh <video.mp4> <out-dir>}"; out="${2:?usage: package.sh <video.mp4> <out-dir>}"
[ -f "$in" ] || { echo "no such file: $in" >&2; exit 1; }
mkdir -p "$out"
# a leftover segment from an older cut would be uploaded with the new one
[ -z "$(ls -A "$out")" ] || { echo "$out is not empty: use a new folder" >&2; exit 1; }

# orientation and sound
IFS=, read -r w h < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$in")
[ -n "${w:-}" ] && [ -n "${h:-}" ] || { echo "no video stream in $in" >&2; exit 1; }
has_audio=0; [ -n "$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$in")" ] && has_audio=1
if [ "$h" -gt "$w" ]; then
  # reel: by width. -2 keeps the height even
  sc=("scale=1080:-2" "scale=720:-2" "scale=480:-2" "scale=360:-2"); psc="scale=720:-2"
else
  sc=("scale=-2:1080" "scale=-2:720" "scale=-2:480" "scale=-2:360"); psc="scale=-2:720"
fi

maps=(-map "[v0]" -map "[v1]" -map "[v2]" -map "[v3]"); vsm="v:0 v:1 v:2 v:3"; aopts=()
if [ "$has_audio" = 1 ]; then
  maps+=(-map 0:a -map 0:a -map 0:a -map 0:a); vsm="v:0,a:0 v:1,a:1 v:2,a:2 v:3,a:3"; aopts=(-c:a aac -b:a 128k -ac 2)
fi
# diagrams and text compress well: these rates are kept modest, and capped so a busy scene can't spike
ffmpeg -hide_banner -loglevel error -y -i "$in" \
  -filter_complex "[0:v]split=4[a][b][c][d];[a]${sc[0]}[v0];[b]${sc[1]}[v1];[c]${sc[2]}[v2];[d]${sc[3]}[v3]" \
  "${maps[@]}" \
  -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -sc_threshold 0 -force_key_frames "expr:gte(t,n_forced*6)" \
  -b:v:0 3000k -maxrate:v:0 3600k -bufsize:v:0 6000k \
  -b:v:1 1600k -maxrate:v:1 1900k -bufsize:v:1 3200k \
  -b:v:2 800k  -maxrate:v:2 950k  -bufsize:v:2 1600k \
  -b:v:3 450k  -maxrate:v:3 550k  -bufsize:v:3 900k \
  ${aopts[@]+"${aopts[@]}"} \
  -f hls -hls_time 6 -hls_playlist_type vod -hls_flags independent_segments \
  -hls_segment_filename "$out/r%v_%04d.ts" -master_pl_name master.m3u8 \
  -var_stream_map "$vsm" "$out/r%v.m3u8"
# the poster: a frame a few seconds in (past any fade from black)
ffmpeg -hide_banner -loglevel error -y -ss 3 -i "$in" -frames:v 1 -vf "$psc" -q:v 3 "$out/poster.jpg" || true
[ -s "$out/poster.jpg" ] || ffmpeg -hide_banner -loglevel error -y -i "$in" -frames:v 1 -vf "$psc" -q:v 3 "$out/poster.jpg"
# the captions: the render's .srt beside the video, as WebVTT for the player
srt="${in%.*}.srt"
if [ -f "$srt" ]; then ffmpeg -hide_banner -loglevel error -y -i "$srt" "$out/captions.vtt"; fi
echo "packaged: $(ls "$out" | wc -l) files, $(du -sh "$out" | cut -f1) in $out ($([ "$h" -gt "$w" ] && echo reel || echo video), $([ "$has_audio" = 1 ] && echo audio || echo silent))"
