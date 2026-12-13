#!/usr/bin/env python3
"""Real voice: the ElevenLabs voice-over for a video or reel folder, written in exactly the format of the stand-in
voice (standin_voice.py): audio/<id>.mp3 and audio/<id>.words.json, so a folder switches from stand-in to real voice
with no other change (then re-run prep_data, render and compose). Python standard library only.

  python3 real_voice.py --check                       free key check (read-only calls, zero credits)
  python3 real_voice.py <folder>                      dry run (default): characters per scene and in total, nothing sent
  python3 real_voice.py <folder> --yes                generate the scenes that need it (this spends credits)
  options: --id reel (a reel's single clip; the default when scenes.json has no "scenes"), --force (overwrite a clip
           this script did not make and that is not a verified stand-in), --endpoint tts|dialogue (see below)

The key comes only from the environment variable ELEVENLABS_API_KEY. It is never printed, logged or put in a file;
errors print the HTTP status and a short code only, never a response body or header.

Voice and model: scenes.json "voice" {voice_id, model} (Ava, eleven_v4 by default).

--check makes two read-only metadata calls: GET /v1/voices/{voice_id} (needs the voices_read permission) and GET
/v1/models (models_read). Neither generates audio, so neither spends credits. It prints only: key accepted, the HTTP
status of each call, voice found, model available.

Endpoint: the docs for POST /v1/text-to-speech/{voice_id}/with-timestamps do not list eleven_v4 (they say only that the
model needs can_do_text_to_speech, shown by --check), and the Models page says "Eleven v4 is available via the Text to
Dialogue API". So the default --endpoint tts tries what the docs describe for speech, and --endpoint dialogue uses POST
/v1/text-to-dialogue/with-timestamps with one input (same alignment fields; the docs advise at most 2,000 characters
per request, which the script enforces). A rejected request (4xx) is not charged; the script stops at the first failure.

Word times: the response has character times for the original text; a word is a run of non-space characters, its start
is its first character's start and its end the last one's end, so the words always equal narration.split().

Money safety: dry run by default; --yes to send anything; a request is NEVER retried (it may already have been
charged); the first failure stops the run and keeps the clips already written; a scene whose text and settings are
unchanged since its clip was made (audio/REALVOICE.json) is skipped, so a fixed typo buys one clip."""
import argparse, base64, hashlib, json, os, re, sys, urllib.error, urllib.request

BASE = os.environ.get('ELEVENLABS_API_BASE', 'https://api.elevenlabs.io')   # tests point it at a fake server
KEY_ENV = 'ELEVENLABS_API_KEY'
VOICE_ID, MODEL = 'Qm3vYqvY6yNUsbo2dIyn', 'eleven_v4'                         # Ava, per 08-VIDEOS-AND-REELS 7.1
OUTPUT_FORMAT = 'mp3_44100_128'                                                # same as the stand-in's 44.1 kHz 128k mp3
VOICE_SETTINGS = None                                                          # None = the voice's own saved settings
DIALOGUE_MAX = 2000                                                            # characters per dialogue request (docs)
STATE = 'REALVOICE.json'                                                       # the hash file, next to the clips
MARK = 'STANDIN.txt'                                                           # the stand-in's marker (standin_voice.py)
SAFE_ID = re.compile(r'[A-Za-z0-9_-]+')
TIMEOUT = 300


class Failure(Exception):
    """A request or step failed; the message is already safe to print (no key, no body)."""


def redact(text):
    """Remove the key from any text before it is printed, so no error path can leak it."""
    key = os.environ.get(KEY_ENV, '')
    return text.replace(key, '***') if key else text


def say(*a):
    """Print through the redactor: every line this script prints goes through here."""
    print(redact(' '.join(str(x) for x in a)))


def request(method, path, key, body=None):
    """One HTTP call to ElevenLabs, never retried. Returns (status, parsed JSON or None). A network error raises
    Failure with the error's class name only (its text could echo the URL or headers)."""
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header('xi-api-key', key)
    if data is not None: req.add_header('Content-Type', 'application/json')
    req.add_header('Accept', 'application/json')
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            status, raw = r.status, r.read()
    except urllib.error.HTTPError as e:
        status, raw = e.code, e.read()
    except Exception as e:                                   # connection refused, timeout, TLS: no message text
        raise Failure(f'network error ({type(e).__name__}); the request may have reached the server') from None
    try: return status, json.loads(raw)
    except ValueError: return status, None


def error_code(payload):
    """A short machine code from an error reply ({"detail": {"status": "..."}}), restricted to [a-z_] so that
    nothing else from the body can be printed."""
    d = payload.get('detail') if isinstance(payload, dict) else None
    s = d.get('status') if isinstance(d, dict) else None
    return s if isinstance(s, str) and re.fullmatch(r'[a-z_]{1,40}', s) else ''


def missing_permission(payload):
    """The permission name an error reply says the key lacks (for example models_read), or '' if it names none.
    Only a [a-z_] word after "permission" is returned."""
    d = payload.get('detail') if isinstance(payload, dict) else None
    m = d.get('message') if isinstance(d, dict) else None
    f = re.search(r'permission\s+([a-z_]{3,40})', m) if isinstance(m, str) else None
    return f.group(1) if f else (error_code(payload) if error_code(payload) == 'missing_permissions' else '')


def check(voice_id, model):
    """The free key check: two read-only GETs, then four printed facts. Returns the exit code (0 all good)."""
    key = os.environ.get(KEY_ENV, '')
    if not key:
        say(f'key accepted: no ({KEY_ENV} is not set)'); return 1
    try:
        vs, vp = request('GET', '/v1/voices/' + voice_id, key)
        ms, mp = request('GET', '/v1/models', key)
    except Failure as e:
        say('check failed:', e); return 1
    accepted = (200 <= vs < 300 or 200 <= ms < 300 or
                any(error_code(p) == 'missing_permissions' for p in (vp, mp)))
    voice = vs == 200 and isinstance(vp, dict) and vp.get('voice_id') == voice_id
    entry = next((m for m in mp if isinstance(m, dict) and m.get('model_id') == model), None) \
        if ms == 200 and isinstance(mp, list) else None
    say('key accepted:', 'yes' if accepted else 'no')
    say('voice request HTTP status:', vs)
    say('voice found:', 'yes' if voice else 'no')
    for what, st, p in (('voice', vs, vp), ('models', ms, mp)):
        perm = missing_permission(p) if st in (401, 403) else ''
        if perm: say(f'permission missing for the {what} call:', perm)
    say('models request HTTP status:', ms)
    say(f'model {model} available:', 'yes' if entry else 'no',
        f'(text to speech: {"yes" if entry.get("can_do_text_to_speech") else "no"})' if entry else '')
    return 0 if accepted and voice and entry else 1


def slurp(path, mode='r'):
    """Read a whole file and close it (so no file handle is left open)."""
    with open(path, mode) as f: return f.read()


def sha(path):
    """sha1 of a file, the same checksum the stand-in marker records, to tell a stand-in clip from a real one."""
    return hashlib.sha1(slurp(path, 'rb')).hexdigest()


def clip_hash(text, voice_id, model):
    """Fingerprint of everything that decides what a clip sounds like (text, voice, model, format, settings), so an
    unchanged scene is recognised and not bought again."""
    return hashlib.sha256(json.dumps([text, voice_id, model, OUTPUT_FORMAT, VOICE_SETTINGS], sort_keys=True).encode()).hexdigest()


def read_state(adir):
    """{clip id: {"hash", "chars"}} from audio/REALVOICE.json, or {} if there is none yet."""
    try: return json.loads(slurp(os.path.join(adir, STATE))).get('clips', {})
    except (FileNotFoundError, ValueError): return {}


def write_state(adir, clips):
    """Save the hash file after every clip, so a stopped run keeps what it already paid for."""
    atomic(os.path.join(adir, STATE), json.dumps({'clips': clips}, indent=1, sort_keys=True).encode() + b'\n')


def atomic(path, data):
    """Write a file whole or not at all (temp file, then rename), so a crash never leaves a half clip that looks real."""
    tmp = path + '.part'
    with open(tmp, 'wb') as f: f.write(data)
    os.replace(tmp, path)


def read_mark(adir):
    """{clip id: sha1} from the stand-in marker STANDIN.txt (same parsing as standin_voice.py)."""
    try: lines = slurp(os.path.join(adir, MARK)).splitlines()
    except FileNotFoundError: return {}
    return {l.split()[0]: (l.split() + [''])[1] for l in lines[1:] if l.strip()}


def drop_from_mark(adir, i):
    """The clip is real now: take it out of STANDIN.txt, and delete the file when no stand-in clip is left (7.5)."""
    p = os.path.join(adir, MARK)
    try: lines = slurp(p).splitlines()
    except FileNotFoundError: return
    rest = [l for l in lines[1:] if l.strip() and l.split()[0] != i]
    if rest: atomic(p, ('\n'.join(lines[:1] + rest) + '\n').encode())
    else: os.remove(p)


def load_clips(folder, clip_id):
    """[(id, narration)] for a video (scenes[].narration) or a reel (top-level narration). Also the voice block."""
    J = json.loads(slurp(os.path.join(folder, 'scenes.json')))
    if clip_id or 'scenes' not in J: clips = [(clip_id or 'reel', J.get('narration') or '')]
    else: clips = [(s['id'], s.get('narration') or '') for s in J['scenes']]
    for i, _ in clips:
        if not SAFE_ID.fullmatch(i): raise Failure(f'unsafe clip id {i!r}')
    v = J.get('voice') or {}
    return clips, v.get('voice_id') or VOICE_ID, v.get('model') or MODEL


def plan(adir, clips, voice_id, model, force, endpoint):
    """For each clip decide: skip (no narration), unchanged, generate, or refuse (an existing clip this script
    did not make and that is not a verified stand-in, which may be a paid real voice). Returns [(id, text, action, why)]."""
    state, mark, out = read_state(adir), read_mark(adir), []
    for i, text in clips:
        mp3, words = (os.path.join(adir, i + e) for e in ('.mp3', '.words.json'))
        h = clip_hash(text, voice_id, model)
        if not text.split(): act, why = 'skip', 'no narration'
        elif endpoint == 'dialogue' and len(text) > DIALOGUE_MAX: act, why = 'refuse', f'{len(text)} characters, over the {DIALOGUE_MAX} per dialogue request'
        elif os.path.exists(mp3) and os.path.exists(words) and state.get(i, {}).get('hash') == h: act, why = 'unchanged', 'text and settings unchanged'
        elif not os.path.exists(mp3): act, why = 'generate', 'new'
        elif state.get(i, {}).get('hash') == h: act, why = 'refuse', 'the paid mp3 has no word file: make the words (render/prep_words.js), or delete the mp3 to buy it again'
        elif i in state: act, why = 'generate', 'text or settings changed'
        elif i in mark and mark[i] == sha(mp3): act, why = 'generate', 'replaces the stand-in clip'
        elif force: act, why = 'generate', 'overwrites an existing clip (--force)'
        else: act, why = 'refuse', 'an existing clip not made by this script and not a verified stand-in (may be a paid voice): --force to overwrite'
        out.append((i, text, act, why))
    return out


def words_from_alignment(al, text):
    """Word timings in the stand-in's format [{"text","start","end"}] from ElevenLabs' character times: a word is a
    run of non-space characters. Raises Failure if the result is not exactly text.split(), because cues depend on it."""
    try:
        ch, st, en = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
        if not (len(ch) == len(st) == len(en)): raise ValueError
    except (TypeError, KeyError, ValueError):
        raise Failure('the reply has no usable character timings') from None
    words, cur = [], None
    for c, s, e in zip(ch, st, en):
        if not c or c.isspace():
            if cur: words.append(cur); cur = None
        elif cur: cur['text'] += c; cur['end'] = round(e, 3)
        else: cur = {'text': c, 'start': round(s, 3), 'end': round(e, 3)}
    if cur: words.append(cur)
    if [w['text'] for w in words] != text.split():
        raise Failure('the timed words differ from the narration, so the cues would not find their phrases')
    return words


def synthesise(key, endpoint, voice_id, model, text):
    """One paid call for one clip, never retried. Returns (mp3 bytes, alignment dict). Any non-200 reply raises Failure
    with the status and short code only."""
    if endpoint == 'dialogue':
        path, body = '/v1/text-to-dialogue/with-timestamps?output_format=' + OUTPUT_FORMAT, \
            {'inputs': [{'text': text, 'voice_id': voice_id}], 'model_id': model}
    else:
        path, body = f'/v1/text-to-speech/{voice_id}/with-timestamps?output_format={OUTPUT_FORMAT}', {'text': text, 'model_id': model}
        if VOICE_SETTINGS: body['voice_settings'] = VOICE_SETTINGS
    status, p = request('POST', path, key, body)
    if status != 200 or not isinstance(p, dict):
        c = error_code(p)
        raise Failure(f'HTTP {status}' + (f' ({c})' if c else '') + ' (not retried)')
    try: audio = base64.b64decode(p['audio_base64'], validate=True)
    except (KeyError, ValueError, TypeError): raise Failure('the reply has no audio (the request may have been charged; not retried)') from None
    return audio, p.get('alignment')


def run(folder, clip_id, yes, force, endpoint):
    """Dry run or real generation for a folder. Returns the exit code."""
    clips, voice_id, model = load_clips(folder, clip_id)
    adir = os.path.join(folder, 'audio')
    rows = plan(adir, clips, voice_id, model, force, endpoint)
    say(f'{folder}: voice {voice_id}, model {model}, endpoint {endpoint}' + ('' if yes else '  (DRY RUN: nothing is sent)'))
    for i, text, act, why in rows: say(f'  {i}: {len(text)} characters, {act}: {why}')
    todo = [r for r in rows if r[2] == 'generate']
    say(f'  total narration: {sum(len(r[1]) for r in rows)} characters; to generate: {sum(len(r[1]) for r in todo)} characters in {len(todo)} clips')
    refused = [r[0] for r in rows if r[2] == 'refuse']
    if refused:
        say('refusing, nothing sent:', ', '.join(refused)); return 2
    if not yes:
        say('dry run only: add --yes to generate (this spends credits)'); return 0
    key = os.environ.get(KEY_ENV, '')
    if not key: say(f'{KEY_ENV} is not set'); return 1
    if not todo: say('nothing to generate'); return 0
    os.makedirs(adir, exist_ok=True)
    state = read_state(adir)
    for i, text, _, _ in todo:
        try:
            audio, al = synthesise(key, endpoint, voice_id, model, text)
            atomic(os.path.join(adir, i + '.mp3'), audio)                   # keep what was paid for before anything can fail
            try: words = words_from_alignment(al, text)
            except Failure as e:
                state[i] = {'hash': clip_hash(text, voice_id, model), 'chars': len(text), 'words': False}; write_state(adir, state)
                raise Failure(f'{e}. The mp3 was saved (it was paid for) but has no word file; make the words with render/prep_words.js') from None
            atomic(os.path.join(adir, i + '.words.json'), json.dumps(words).encode())   # same call as the stand-in's json.dump
            state[i] = {'hash': clip_hash(text, voice_id, model), 'chars': len(text)}; write_state(adir, state)
            drop_from_mark(adir, i)
            say(f'  {i}: done, {len(words)} words')
        except Failure as e:
            say(f'  {i}: FAILED: {e}. Stopped; finished clips are kept.'); return 1
    return 0


def main(argv):
    """Command line entry point: parse the options, then run the check or a folder."""
    ap = argparse.ArgumentParser(add_help=False)
    ap.add_argument('folder', nargs='?'); ap.add_argument('--check', action='store_true'); ap.add_argument('--yes', action='store_true')
    ap.add_argument('--force', action='store_true'); ap.add_argument('--id'); ap.add_argument('--voice-id', default=VOICE_ID)
    ap.add_argument('--model', default=MODEL); ap.add_argument('--endpoint', choices=('tts', 'dialogue'), default='tts')
    ap.add_argument('--help', '-h', action='store_true')
    try: a = ap.parse_args(argv)
    except SystemExit: print(__doc__); return 2
    if a.check: return check(a.voice_id, a.model)
    if a.help or not a.folder: print(__doc__); return 2
    try: return run(os.path.abspath(a.folder), a.id, a.yes, a.force, a.endpoint)
    except (Failure, OSError, ValueError, KeyError) as e:
        say('error:', e if isinstance(e, Failure) else type(e).__name__); return 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
