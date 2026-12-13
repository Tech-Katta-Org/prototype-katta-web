#!/usr/bin/env python3
"""Stand-in voice: a free, local draft voice-over (Kokoro) for a video folder, so the video can be built and
rendered before the real ElevenLabs voice exists. Writes audio/<id>.mp3 and audio/<id>.words.json in the same
format as the real ones, plus audio/STANDIN.txt as a marker. When the real voice arrives, overwrite those files
(same narration text!), delete STANDIN.txt, and re-run prep_data, render and compose: every cue is a phrase, so
the picture re-times itself.

  python3 standin_voice.py <video folder>            narrated video: scenes.json "scenes"[].{id, narration}
  python3 standin_voice.py <reel folder> --id reel   reel: scenes.json "narration"

STANDIN.txt lists every stand-in clip with the checksum of its mp3. Any other clip (not listed, changed since,
unfinished) counts as real and is never overwritten without --force. A clip with empty narration is skipped.

Spoken forms: scenes.json may have a top-level "spoken" map from a written word to how it is said, e.g.
{"www.google.com": "w w w dot google dot com"}. Only the stand-in voice reads the spoken form; the narration, the
word list and the captions keep the written form.

Word times: each sentence is synthesised on its own (so sentence starts are exact), and the words inside a
sentence share its length in proportion to their letters. Good enough to lay out and check a draft."""
import hashlib, json, os, re, subprocess, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
MODELS = os.environ.get('KOKORO_MODELS', os.path.join(HERE, 'models'))
VOICE, SPEED, GAP = os.environ.get('KOKORO_VOICE', 'af_heart'), 1.0, 0.28   # pause between sentences (s)

ABBR = {'e.g.', 'i.e.', 'vs.', 'mr.', 'mrs.', 'dr.', 'approx.'}   # a final dot that never ends a sentence
WRAP = '()[]"\'\u201c\u201d\u2018\u2019'

def sentences(text):
    """Split narration into sentences on whole words, so the words written always equal text.split(): a sentence
    ends at a word ending in . ? ! or an ellipsis (closing quotes or brackets allowed), unless the word is an
    abbreviation in ABBR (e.g., i.e.). Dots inside a word (api.zotato.com, 192.168.1.1, 2.5) never split it."""
    out, cur = [], []
    for w in text.split():
        cur.append(w)
        if w.lower().strip(WRAP) not in ABBR and re.search('([.?!]+|…)["\'”’)\\]]*$', w): out.append(cur); cur = []
    return out + [cur] if cur else out

def say(tok, spoken):
    """The form the voice should read for one written word. `spoken` maps a written word to how it is said
    (scenes.json "spoken": {"www.google.com": "w w w dot google dot com"}), so the screen and captions keep the
    written form while the voice says every part of it. Trailing punctuation stays on the spoken form.
    Why: the model skips the dots inside an address, so "www.google.com" came out with no "dot"."""
    m = re.match(r'^(.*?)([.,;:?!]*)$', tok)
    return spoken.get(m.group(1), m.group(1)) + m.group(2)

def voice(k, text, spoken=None):
    out, words, t = [], [], 0.0
    spoken = spoken or {}
    for toks in sentences(text):
        said = [say(x, spoken) for x in toks]
        a, sr = k.create(' '.join(said), voice=VOICE, speed=SPEED, lang='en-us')
        nz = np.nonzero(np.abs(a) > 0.003)[0]                     # trim the clip's own silence, keep soft edges
        pad = int(0.05 * sr)
        a = a[max(0, nz[0] - pad):nz[-1] + pad] if len(nz) else a
        d = len(a) / sr
        w8 = [len(re.sub(r'\W', '', x)) + 1.5 * (1 + x.count(' ')) + (2 if re.search(r'[,;:]$', x) else 0) for x in said]   # weight by what is said
        tot, acc = sum(w8), 0.0
        for x, w in zip(toks, w8):
            st = t + d * acc / tot; acc += w; en = t + d * acc / tot
            words.append({'text': x, 'start': round(st, 3), 'end': round(en - 0.02, 3)})
        out += [a, np.zeros(int(GAP * sr), dtype=a.dtype)]; t += d + GAP
    return np.concatenate(out[:-1]), sr, words

MARK = 'STANDIN.txt'
NOTE = ('Stand-in voice (Kokoro {v}), not the real voice-over. Replace every clip listed below with the ElevenLabs '
        'one (same text) and delete this file before committing.\n')
def sha(path):
    return hashlib.sha1(open(path, 'rb').read()).hexdigest()

def read_mark(adir):
    """{clip id: sha1 of its stand-in mp3}. An empty sha1 means the clip was started and never finished."""
    try: lines = open(os.path.join(adir, MARK)).read().splitlines()
    except FileNotFoundError: return {}
    return {l.split()[0]: (l.split() + [''])[1] for l in lines[1:] if l.strip()}

def write_mark(adir, m):
    open(os.path.join(adir, MARK), 'w').write(NOTE.format(v=VOICE) + ''.join(f'{i} {m[i]}'.rstrip() + '\n' for i in sorted(m)))

def is_real(adir, i, m):
    """Only a clip whose mp3 matches the checksum the marker recorded is a stand-in. Anything else that exists
    (not listed, replaced since, unfinished, or from an older marker without checksums) counts as real."""
    mp3 = os.path.join(adir, i + '.mp3')
    return os.path.exists(mp3) and m.get(i, '') != sha(mp3)

def main():
    if len(sys.argv) < 2 or sys.argv[1].startswith('-'): sys.exit(__doc__)
    folder = os.path.abspath(sys.argv[1]); J = json.load(open(os.path.join(folder, 'scenes.json')))
    clips = [(sys.argv[sys.argv.index('--id') + 1], J.get('narration') or '')] if '--id' in sys.argv \
        else [(s['id'], s.get('narration') or '') for s in J['scenes']]
    adir = os.path.join(folder, 'audio'); os.makedirs(adir, exist_ok=True)
    m = read_mark(adir)
    for i, t in clips:
        if not t.split():
            print(i, 'skipped: no narration' + (' (its old stand-in clip is still in audio/: delete it)' if i in m else ''))
    clips = [(i, t) for i, t in clips if t.split()]
    real = [i for i, _ in clips if is_real(adir, i, m)]
    if real and '--force' not in sys.argv:
        sys.exit(f'refusing: {adir} has clips not verified as stand-ins ({", ".join(real)}). They may be the real '
                 'voice. If they are stand-ins (from a failed run or an older version of this script), pass --force.')
    k = Kokoro(os.path.join(MODELS, 'kokoro-v1.0.onnx'), os.path.join(MODELS, 'voices-v1.0.bin'))
    for i, text in clips:
        m[i] = ''; write_mark(adir, m)                       # mark before writing, so a failed run stays marked
        a, sr, words = voice(k, text, J.get('spoken'))
        if [w['text'] for w in words] != text.split():            # cues depend on it: never write a mismatch
            raise SystemExit(f'{i}: word list does not match the narration')
        wav, mp3 = os.path.join(adir, i + '.wav'), os.path.join(adir, i + '.mp3'); sf.write(wav, a, sr)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ar', '44100', '-b:a', '128k', mp3], check=True); os.remove(wav)
        json.dump(words, open(os.path.join(adir, i + '.words.json'), 'w'))
        m[i] = sha(mp3); write_mark(adir, m)
        print(i, f'{len(a) / sr:.1f} s', len(words), 'words')

main()
