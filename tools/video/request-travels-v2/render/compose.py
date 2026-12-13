#!/usr/bin/env python3
"""Compose the final video: the rendered parts joined by copy, the delayed audio mix (loudnorm, two pass),
the SRT, the chapter list, the check frames and the contact sheet.   python3 compose.py [--skip-video] [--low]
Why: every cue and every audio clip is placed from timeline.json, so picture and voice cannot drift."""
import json, os, re, subprocess, sys, glob, math, time

HERE = os.path.dirname(os.path.abspath(__file__))
V = os.path.dirname(HERE)
OUT = os.path.join(V, 'out')
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
FPS = TL['fps']
SC = TL['scenes']
TOTAL = TL['totalFrames'] / FPS
# the file name says the voice is a stand-in: this is a draft, not the finished video
# the output name can be given (--name request-travels-standin-draft-v2) so an older draft is never overwritten
NAME = os.path.basename(V)  # the folder's own name: GitHub's render step looks for out/<folder>.mp4 and .srt
final = os.path.join(OUT, NAME + '.mp4')
SEG = os.path.join(OUT, 'seg-low' if '--low' in sys.argv else 'seg')


def run(cmd, **kw):
    print('+', ' '.join(cmd)[:300], flush=True)
    return subprocess.run(cmd, check=True, **kw)


def srt_time(t):
    t = max(0, t); ms = round(t * 1000)
    return '%02d:%02d:%02d,%03d' % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)


def build_srt():
    # Why: captions come from the same word timings as the picture, so the .srt matches the burned-in captions
    cues = []
    for s in SC:
        base = s['start'] + s['lead']
        for c in s['caps']:
            cues.append([base + c['start'], base + c['end'], c['text']])
    cues.sort(key=lambda c: c[0])
    for i in range(len(cues) - 1):
        cues[i][1] = min(cues[i][1], cues[i + 1][0] - 0.02)
    with open(os.path.join(OUT, os.path.basename(V) + '.srt'), 'w') as f:
        for i, c in enumerate(cues, 1):
            f.write('%d\n%s --> %s\n%s\n\n' % (i, srt_time(c[0]), srt_time(c[1]), c[2]))
    print('srt cues', len(cues))


def build_chapters():
    # Why: chapter markers (one per scene) let a viewer jump to a scene
    with open(os.path.join(OUT, 'chapters.txt'), 'w') as f:
        for s in SC:
            t = int(s['start']); f.write('%d:%02d %s\n' % (t // 60, t % 60, s['heading'].split('. ', 1)[1]))


def build_audio():
    ins, fl, labels = [], [], []
    voiced = [s for s in SC if s['voiced']]   # the silent scene has no clip
    for i, s in enumerate(voiced):
        ins += ['-i', os.path.join(V, 'audio', s['id'] + '.mp3')]
        d = round((s['start'] + s['lead']) * 1000)
        fl.append('[%d:a]aresample=48000,aformat=channel_layouts=stereo,adelay=%d|%d[a%d]' % (i, d, d, i)); labels.append('[a%d]' % i)
    fl.append(''.join(labels) + 'amix=inputs=%d:normalize=0:dropout_transition=0,atrim=0:%.4f,asetpts=N/SR/TB[mix]' % (len(voiced), TOTAL))
    mix = os.path.join(OUT, 'mix.wav')
    run(['ffmpeg', '-y', '-loglevel', 'error'] + ins + ['-filter_complex', ';'.join(fl), '-map', '[mix]', '-ar', '48000', '-c:a', 'pcm_s16le', mix])
    # pass 1: measure
    p = subprocess.run(['ffmpeg', '-hide_banner', '-i', mix, '-af', 'loudnorm=I=-16:TP=-2.4:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    m = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', p.stderr, re.S).group(0))
    print('measured', {k: m[k] for k in ('input_i', 'input_tp', 'input_lra', 'input_thresh', 'target_offset')})
    af = 'loudnorm=I=-16:TP=-2.4:LRA=11:measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true' % (m['input_i'], m['input_tp'], m['input_lra'], m['input_thresh'], m['target_offset'])
    norm = os.path.join(OUT, 'mix-norm.wav')
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mix, '-af', af + ',aresample=48000', '-c:a', 'pcm_s16le', norm])
    return norm


def build_video():
    # the parts were encoded as MPEG-TS, so they join by plain copy; no second encode, no second loss
    parts = sorted(glob.glob(os.path.join(SEG, 'seg*.ts')), key=lambda p: int(re.search(r'seg(\d+)', p).group(1)))
    lst = os.path.join(OUT, 'parts.txt'); open(lst, 'w').write(''.join("file '%s'\n" % p for p in parts))
    tmp = os.path.join(OUT, 'video-noaudio.mp4')
    run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', tmp])
    audio = build_audio()
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'apad', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-t', '%.4f' % TOTAL, final])


def build_checks():
    d = os.path.join(OUT, 'check')
    os.makedirs(d, exist_ok=True)
    for f in glob.glob(os.path.join(d, '*.png')): os.remove(f)
    n = int(TOTAL // 20)
    for i in range(n + 1):
        t = 10 + i * 20
        if t >= TOTAL - 0.2: break
        run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', '%.2f' % t, '-i', final, '-frames:v', '1', os.path.join(d, 'check-%04ds.png' % t)])
    files = sorted(glob.glob(os.path.join(d, '*.png')))
    rows = math.ceil(len(files) / 4)
    run(['ffmpeg', '-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', os.path.join(d, '*.png'), '-vf', 'scale=480:270,tile=4x%d:padding=6:color=0x121218' % rows, '-frames:v', '1', os.path.join(OUT, 'contact-sheet.png')])
    print('check frames', len(files))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    build_srt(); build_chapters()
    if '--skip-video' not in sys.argv:
        build_video()
    build_checks()
