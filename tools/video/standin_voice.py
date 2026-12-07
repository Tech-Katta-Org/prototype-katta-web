#!/usr/bin/env python3
"""Stand-in voice: a free, local draft voice-over (Kokoro) for a video folder, so the video can be built and
rendered before the real ElevenLabs voice exists. Writes audio/<id>.mp3 and audio/<id>.words.json in the same
format as the real ones, plus audio/STANDIN.txt as a marker. When the real voice arrives, overwrite those files
(same narration text!), delete STANDIN.txt, and re-run prep_data, render and compose: every cue is a phrase, so
the picture re-times itself.

  python3 standin_voice.py <video folder>            narrated video: scenes.json "scenes"[].{id, narration}
  python3 standin_voice.py <reel folder> --id reel   reel: scenes.json "narration"

STANDIN.txt lists every stand-in clip id; a clip whose mp3 exists but isn't listed counts as real and is never
overwritten without --force. A clip with empty narration is skipped.

Word times: each sentence is synthesised on its own (so sentence starts are exact), and the words inside a
sentence share its length in proportion to their letters. Good enough to lay out and check a draft."""
import json, os, re, subprocess, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.environ.get('KOKORO_MODELS', os.path.join(HERE, 'models'))
VOICE, SPEED, GAP = os.environ.get('KOKORO_VOICE', 'af_heart'), 1.0, 0.28   # pause between sentences (s)

def sentences(text):
    """Split narration into sentences on whole words, so the words written always equal text.split(): a sentence
    ends at a word ending in . ? or ! (closing quotes or brackets allowed). Dots inside a word (api.zotato.com,
    192.168.1.1, 2.5) never split it."""
    out, cur = [], []
    for w in text.split():
        cur.append(w)
        if re.search(r'[.?!]+["\'”’)\]]*$', w): out.append(cur); cur = []
    return out + [cur] if cur else out

def voice(k, text):
    out, words, t = [], [], 0.0
    for toks in sentences(text):
        a, sr = k.create(' '.join(toks), voice=VOICE, speed=SPEED, lang='en-us')
        nz = np.nonzero(np.abs(a) > 0.003)[0]                     # trim the clip's own silence, keep soft edges
        pad = int(0.05 * sr)
        a = a[max(0, nz[0] - pad):nz[-1] + pad] if len(nz) else a
        d = len(a) / sr
        w8 = [len(re.sub(r'\W', '', x)) + 1.5 + (2 if re.search(r'[,;:]$', x) else 0) for x in toks]
        tot, acc = sum(w8), 0.0
        for x, w in zip(toks, w8):
            st = t + d * acc / tot; acc += w; en = t + d * acc / tot
            words.append({'text': x, 'start': round(st, 3), 'end': round(en - 0.02, 3)})
        out += [a, np.zeros(int(GAP * sr), dtype=a.dtype)]; t += d + GAP
    return np.concatenate(out[:-1]), sr, words

MARK = 'STANDIN.txt'
NOTE = ('Stand-in voice (Kokoro {v}), not the real voice-over. Replace every clip listed below with the ElevenLabs '
        'one (same text) and delete this file before committing.\n')

def standin_ids(adir):
    """Clip ids the marker lists as stand-ins (one per line after the note)."""
    try: lines = open(os.path.join(adir, MARK)).read().splitlines()
    except FileNotFoundError: return set()
    ids = {l.strip() for l in lines[1:] if l.strip()}
    # an early marker had the note only: then every clip in the folder is a stand-in
    return ids or {f[:-4] for f in os.listdir(adir) if f.endswith('.mp3')}

def mark(adir, ids):
    open(os.path.join(adir, MARK), 'w').write(NOTE.format(v=VOICE) + ''.join(i + '\n' for i in sorted(ids)))

def main():
    if len(sys.argv) < 2 or sys.argv[1].startswith('-'): sys.exit(__doc__)
    folder = os.path.abspath(sys.argv[1]); J = json.load(open(os.path.join(folder, 'scenes.json')))
    clips = [(sys.argv[sys.argv.index('--id') + 1], J['narration'])] if '--id' in sys.argv else [(s['id'], s.get('narration', '')) for s in J['scenes']]
    adir = os.path.join(folder, 'audio'); os.makedirs(adir, exist_ok=True)
    stand = standin_ids(adir)
    real = [i for i, _ in clips if os.path.exists(os.path.join(adir, i + '.mp3')) and i not in stand]
    if real and '--force' not in sys.argv:
        sys.exit(f'refusing: {adir} has real voice clips ({", ".join(real)}); pass --force to overwrite them')
    k = Kokoro(os.path.join(MODELS, 'kokoro-v1.0.onnx'), os.path.join(MODELS, 'voices-v1.0.bin'))
    for i, text in clips:
        if not text.split():
            print(i, 'skipped: no narration'); continue
        stand.add(i); mark(adir, stand)                       # mark before writing, so a failed run stays marked
        a, sr, words = voice(k, text)
        assert [w['text'] for w in words] == text.split(), f'{i}: word list does not match the narration'
        wav = os.path.join(adir, i + '.wav'); sf.write(wav, a, sr)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ar', '44100', '-b:a', '128k', os.path.join(adir, i + '.mp3')], check=True); os.remove(wav)
        json.dump(words, open(os.path.join(adir, i + '.words.json'), 'w'))
        print(i, f'{len(a) / sr:.1f} s', len(words), 'words')

main()
