#!/usr/bin/env python3
"""Stand-in voice: a free, local draft voice-over (Kokoro) for a video folder, so the video can be built and
rendered before the real ElevenLabs voice exists. Writes audio/<id>.mp3 and audio/<id>.words.json in the same
format as the real ones, plus audio/STANDIN.txt as a marker. When the real voice arrives, overwrite those files
(same narration text!), delete STANDIN.txt, and re-run prep_data, render and compose: every cue is a phrase, so
the picture re-times itself.

  python3 standin_voice.py <video folder>            narrated video: scenes.json "scenes"[].{id, narration}
  python3 standin_voice.py <reel folder> --id reel   reel: scenes.json "narration"

Word times: each sentence is synthesised on its own (so sentence starts are exact), and the words inside a
sentence share its length in proportion to their letters. Good enough to lay out and check a draft."""
import json, os, re, subprocess, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.environ.get('KOKORO_MODELS', os.path.join(HERE, 'models'))
VOICE, SPEED, GAP = os.environ.get('KOKORO_VOICE', 'af_heart'), 1.0, 0.28   # pause between sentences (s)

def sentences(text):
    return [s.strip() for s in re.findall(r'[^.?!]+(?:[.?!]+["\')]?|$)', re.sub(r'(\d)\.(\d)', '\\1\u0001\\2', text)) if s.strip()]

def voice(k, text):
    out, words, t = [], [], 0.0
    for s in sentences(text):
        s = s.replace('\u0001', '.')
        a, sr = k.create(s, voice=VOICE, speed=SPEED, lang='en-us')
        nz = np.nonzero(np.abs(a) > 0.01)[0]                      # trim the clip's own silence
        a = a[max(0, nz[0] - 240):nz[-1] + 240] if len(nz) else a
        d = len(a) / sr
        toks = s.split()
        w8 = [len(re.sub(r'\W', '', x)) + 1.5 + (2 if re.search(r'[,;:]$', x) else 0) for x in toks]
        tot, acc = sum(w8), 0.0
        for x, w in zip(toks, w8):
            st = t + d * acc / tot; acc += w; en = t + d * acc / tot
            words.append({'text': x, 'start': round(st, 3), 'end': round(en - 0.02, 3)})
        out += [a, np.zeros(int(GAP * sr), dtype=a.dtype)]; t += d + GAP
    return np.concatenate(out[:-1]), sr, words

def main():
    folder = os.path.abspath(sys.argv[1]); J = json.load(open(os.path.join(folder, 'scenes.json')))
    clips = [(sys.argv[sys.argv.index('--id') + 1], J['narration'])] if '--id' in sys.argv else [(s['id'], s['narration']) for s in J['scenes']]
    adir = os.path.join(folder, 'audio'); os.makedirs(adir, exist_ok=True)
    real = [i for i, _ in clips if os.path.exists(os.path.join(adir, i + '.mp3'))]
    if real and not os.path.exists(os.path.join(adir, 'STANDIN.txt')) and '--force' not in sys.argv:
        sys.exit(f'refusing: {adir} already has real voice clips ({", ".join(real)}); pass --force to overwrite')
    k = Kokoro(os.path.join(MODELS, 'kokoro-v1.0.onnx'), os.path.join(MODELS, 'voices-v1.0.bin'))
    for i, text in clips:
        a, sr, words = voice(k, text)
        wav = os.path.join(adir, i + '.wav'); sf.write(wav, a, sr)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ar', '44100', '-b:a', '128k', os.path.join(adir, i + '.mp3')], check=True); os.remove(wav)
        json.dump(words, open(os.path.join(adir, i + '.words.json'), 'w'))
        print(i, f'{len(a) / sr:.1f} s', len(words), 'words')
    open(os.path.join(adir, 'STANDIN.txt'), 'w').write(f'Stand-in voice (Kokoro {VOICE}), not the real voice-over. Replace every clip with the ElevenLabs one (same text) and delete this file before committing.\n')

main()
