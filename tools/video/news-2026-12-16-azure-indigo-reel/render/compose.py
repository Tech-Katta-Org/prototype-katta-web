#!/usr/bin/env python3
"""Mux the reel: loudness-normalise the voice-over (two-pass loudnorm, -14 LUFS, true peak <= -2.5 dBTP before AAC (AAC adds about 0.6 dB, so the file stays under -1 dBTP)),
mux it with out/video-noaudio.mp4 (from render.js --video) into out/news-2026-12-16-azure-indigo-reel.mp4 (+faststart), then write
the contact sheet (a frame every 2 s, taken from the finished file) and the review sheet out/review/sheet.png (a frame every 1 s plus the last).   python3 compose.py [--sheet-only]"""
import json, os, re, subprocess, sys, glob
HERE = os.path.dirname(os.path.abspath(__file__)); V = os.path.dirname(HERE); OUT = os.path.join(V, 'out')
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); TOTAL = TL['total']
final = os.path.join(OUT, 'news-2026-12-16-azure-indigo-reel.mp4')
I, TP, LRA = -14, -2.5, 11

def run(cmd, **kw):
    # one place that prints and checks every child process, so a failed ffmpeg stops the build instead of passing silently
    print('+', ' '.join(cmd)[:260], flush=True); return subprocess.run(cmd, check=True, **kw)

def build_audio():
    # two-pass loudnorm: the first pass measures, the second applies the measured values, so the loudness is exact and the true peak stays under -1 dBTP after AAC
    src = os.path.join(V, 'audio', 'reel.mp3'); pre = 'aresample=48000,aformat=channel_layouts=stereo'
    p = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', f'{pre},loudnorm=I={I}:TP={TP}:LRA={LRA}:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    m = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', p.stderr, re.S).group(0))
    print('measured', {k: m[k] for k in ('input_i', 'input_tp', 'input_lra', 'input_thresh', 'target_offset')})
    af = f'{pre},loudnorm=I={I}:TP={TP}:LRA={LRA}:measured_I={m["input_i"]}:measured_TP={m["input_tp"]}:measured_LRA={m["input_lra"]}:measured_thresh={m["input_thresh"]}:offset={m["target_offset"]}:linear=true,aresample=48000'
    norm = os.path.join(OUT, 'voice-norm.wav')
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-af', af, '-c:a', 'pcm_s16le', norm])
    return norm

def build_final():
    # the finished file: the silent video joined to the normalised voice, padded with silence to the video's full length (the hold after the voice)
    audio = build_audio()
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(OUT, 'video-noaudio.mp4'), '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
         '-af', 'apad', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', '-t', '%.4f' % TOTAL, final])

def build_sheet():
    # the contact sheet is cut from the finished file (not the renders), so it shows what the viewer gets
    from PIL import Image, ImageDraw, ImageFont
    d = os.path.join(OUT, 'check'); os.makedirs(d, exist_ok=True)
    for f in glob.glob(os.path.join(d, '*.png')): os.remove(f)
    ts = [t for t in range(0, int(TOTAL), 2)] + [round(TOTAL - 0.1, 2)]
    ims = []
    for t in ts:
        f = os.path.join(d, 'f%05.1f.png' % t)
        run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', '%.2f' % t, '-i', final, '-frames:v', '1', f]); ims.append((t, f))
    cols, w, h, pad = 6, 270, 480, 8
    rows = -(-len(ims) // cols)
    sheet = Image.new('RGB', (cols * (w + pad) + pad, rows * (h + pad) + pad), (18, 18, 24)); dr = ImageDraw.Draw(sheet)
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 20)
    except Exception: font = ImageFont.load_default()
    for i, (t, f) in enumerate(ims):
        x, y = pad + (i % cols) * (w + pad), pad + (i // cols) * (h + pad)
        sheet.paste(Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS), (x, y))
        dr.rectangle([x, y, x + 74, y + 26], fill=(0, 0, 0)); dr.text((x + 6, y + 2), '%.0fs' % t, fill=(255, 255, 255), font=font)
    sheet.save(os.path.join(OUT, 'contact-sheet.png')); print('contact sheet', len(ims), 'frames')

def build_review():
    # the review sheet is denser than the contact sheet (a frame every 1 s plus the last one), cut from the finished file: a reviewer sees every beat, and short beats (kinetic words, chips) are not skipped
    from PIL import Image, ImageDraw, ImageFont
    d = os.path.join(OUT, 'review'); os.makedirs(d, exist_ok=True)
    ts = [float(t) for t in range(0, int(TOTAL))] + [round(TOTAL - 0.1, 2)]
    ims = []
    for t in ts:
        f = os.path.join(d, 'r%05.1f.png' % t)
        run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', '%.2f' % t, '-i', final, '-frames:v', '1', f]); ims.append((t, f))
    cols, w, h, pad = 6, 270, 480, 6
    rows = -(-len(ims) // cols)
    sheet = Image.new('RGB', (cols * (w + pad) + pad, rows * (h + pad) + pad), (18, 18, 24)); dr = ImageDraw.Draw(sheet)
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', 20)
    except Exception: font = ImageFont.load_default()
    for i, (t, f) in enumerate(ims):
        x, y = pad + (i % cols) * (w + pad), pad + (i // cols) * (h + pad)
        sheet.paste(Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS), (x, y))
        dr.rectangle([x, y, x + 74, y + 26], fill=(0, 0, 0)); dr.text((x + 6, y + 2), '%.1fs' % t, fill=(255, 255, 255), font=font)
    sheet.save(os.path.join(d, 'sheet.png')); print('review sheet', len(ims), 'frames')

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if '--sheet-only' not in sys.argv: build_final()
    build_sheet()
    build_review()
