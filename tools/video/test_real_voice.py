"""Tests for real_voice.py against a fake ElevenLabs server on 127.0.0.1: no real network, no real key, no credits.
Run: python3 -m unittest tools/video/test_real_voice.py   (standard library only)"""
import base64, contextlib, importlib.util, io, json, os, re, tempfile, threading, unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
KEY = 'sk_fake_KEY_0123456789abcdef'
FAKE_MP3 = b'ID3fake-mp3-bytes'


def get(path, mode='r'):
    """Read a whole file and close it."""
    with open(path, mode) as f: return f.read()


def put(path, data):
    """Write bytes to a file (making its folder first) and close it."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f: f.write(data)


def load():
    """Import real_voice.py by path, so the tests need no package layout."""
    spec = importlib.util.spec_from_file_location('real_voice', os.path.join(HERE, 'real_voice.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


def alignment(text):
    """A character alignment like ElevenLabs' for a text: 0.1 s per character."""
    return {'characters': list(text), 'character_start_times_seconds': [round(i * 0.1, 3) for i in range(len(text))],
            'character_end_times_seconds': [round(i * 0.1 + 0.08, 3) for i in range(len(text))]}


class Fake:
    """A fake ElevenLabs server whose behaviour each test sets: what GETs answer, which POST fails, and a log of calls."""
    def __init__(self):
        self.log, self.post_status, self.fail_on_call, self.get_replies = [], 200, None, {}
        outer = self

        class H(BaseHTTPRequestHandler):
            def log_message(self, *a): pass
            def reply(self, status, obj, extra=None):
                raw = json.dumps(obj).encode()
                self.send_response(status); self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(raw)))
                for k, v in (extra or {}).items(): self.send_header(k, v)
                self.end_headers(); self.wfile.write(raw)
            def do_GET(self):
                outer.log.append(('GET', self.path, self.headers.get('xi-api-key')))
                if self.headers.get('xi-api-key') != KEY:
                    return self.reply(401, {'detail': {'status': 'invalid_api_key', 'message': 'Invalid API key ' + str(self.headers.get('xi-api-key'))}})
                key = 'voice' if '/v1/voices/' in self.path else 'models'
                if key in outer.get_replies: return self.reply(*outer.get_replies[key])
                if key == 'voice': return self.reply(200, {'voice_id': self.path.rsplit('/', 1)[1], 'name': 'Secret Name', 'category': 'x'})
                self.reply(200, [{'model_id': 'eleven_v3', 'can_do_text_to_speech': True},
                                 {'model_id': 'eleven_v4', 'can_do_text_to_speech': True, 'token_cost_factor': 1.0}])
            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
                outer.log.append(('POST', self.path, body))
                n = sum(1 for e in outer.log if e[0] == 'POST')
                if outer.fail_on_call == n or outer.post_status != 200:
                    st = outer.post_status if outer.post_status != 200 else 500
                    return self.reply(st, {'detail': {'status': 'quota_exceeded', 'message': 'echo ' + str(self.headers.get('xi-api-key'))}})
                text = body['text'] if 'text' in body else body['inputs'][0]['text']
                self.reply(200, {'audio_base64': base64.b64encode(FAKE_MP3 + text.encode()).decode(), 'alignment': alignment(text),
                                 'normalized_alignment': alignment(text)})
        self.srv = HTTPServer(('127.0.0.1', 0), H)
        self.url = 'http://127.0.0.1:%d' % self.srv.server_port
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()

    def posts(self):
        """The POST calls the fake has seen, i.e. the paid ones."""
        return [e for e in self.log if e[0] == 'POST']


class T(unittest.TestCase):
    """Each test gets a fresh fake server, a temp video folder and the module pointed at them."""
    def setUp(self):
        self.fake = Fake(); self.tmp = tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup)
        self.addCleanup(self.fake.srv.server_close); self.addCleanup(self.fake.srv.shutdown)
        self.rv = load(); self.rv.BASE = self.fake.url
        os.environ['ELEVENLABS_API_KEY'] = KEY; self.addCleanup(os.environ.pop, 'ELEVENLABS_API_KEY', None)
        self.folder = os.path.join(self.tmp.name, 'vid'); os.makedirs(self.folder)
        self.scenes = {'title': 't', 'voice': {'voice_id': 'Qm3vYqvY6yNUsbo2dIyn', 'model': 'eleven_v4'}, 'scenes': [
            {'id': 's00-open', 'narration': 'It is Friday. Priya opens api.zotato.example now.'},
            {'id': 's01-empty', 'narration': ''},
            {'id': 's02-next', 'narration': 'Redis answers in 2.5 ms.'},
            {'id': 's03-last', 'narration': 'Read the full article.'}]}
        self.save()

    def save(self):
        """Write the scenes.json of the temp folder."""
        put(os.path.join(self.folder, 'scenes.json'), json.dumps(self.scenes).encode())

    def go(self, *args):
        """Run main() with args, return (exit code, everything it printed on stdout and stderr)."""
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = self.rv.main(list(args))
        return code, out.getvalue() + err.getvalue()

    def adir(self, name=''):
        """Path inside the folder's audio directory."""
        return os.path.join(self.folder, 'audio', name)

    # dry run
    def test_dry_run_sends_nothing_and_counts_characters(self):
        os.environ.pop('ELEVENLABS_API_KEY')                   # a dry run must not need the key
        code, out = self.go(self.folder)
        self.assertEqual(code, 0); self.assertEqual(self.fake.log, [])
        self.assertFalse(os.path.exists(self.adir()))
        n = [len(s['narration']) for s in self.scenes['scenes']]
        self.assertIn(f's00-open: {n[0]} characters, generate', out)
        self.assertIn('s01-empty: 0 characters, skip: no narration', out)
        self.assertIn(f'total narration: {sum(n)} characters', out)
        self.assertIn('DRY RUN', out)

    def test_yes_without_key_stops_before_any_request(self):
        os.environ.pop('ELEVENLABS_API_KEY')
        code, _ = self.go(self.folder, '--yes')
        self.assertEqual(code, 1); self.assertEqual(self.fake.log, [])

    # output format
    def test_output_matches_the_stand_in_format(self):
        code, out = self.go(self.folder, '--yes')
        self.assertEqual(code, 0, out)
        self.assertEqual(sorted(os.listdir(self.adir())), sorted(
            ['s00-open.mp3', 's00-open.words.json', 's02-next.mp3', 's02-next.words.json', 's03-last.mp3', 's03-last.words.json', 'REALVOICE.json']))
        for s in self.scenes['scenes']:
            if not s['narration']: continue
            raw = get(self.adir(s['id'] + '.words.json'))
            words = json.loads(raw)
            self.assertEqual(raw, json.dumps(words))                       # json.dump's default layout, as the stand-in writes
            self.assertEqual([w['text'] for w in words], s['narration'].split())
            for w in words:
                self.assertEqual(list(w), ['text', 'start', 'end'])
                self.assertIsInstance(w['start'], float); self.assertLess(w['start'], w['end'])
            self.assertTrue(get(self.adir(s['id'] + '.mp3'), 'rb').startswith(FAKE_MP3))
        self.assertEqual(len(self.fake.posts()), 3)                       # the empty scene bought nothing
        path, body = self.fake.posts()[0][1:]
        self.assertTrue(path.startswith('/v1/text-to-speech/Qm3vYqvY6yNUsbo2dIyn/with-timestamps'))
        self.assertEqual(body['model_id'], 'eleven_v4')

    def test_same_layout_as_the_stand_in_and_the_real_clips_in_the_repo(self):
        src = get(os.path.join(HERE, 'standin_voice.py'))
        self.assertIn("json.dump(words, open(os.path.join(adir, i + '.words.json'), 'w'))", src)
        self.assertIn("os.path.join(adir, i + '.mp3')", src)
        ref = os.path.join(HERE, 'networking-reel', 'audio', 'reel.words.json')
        if os.path.exists(ref):
            self.assertEqual(set(json.loads(get(ref))[0]), {'text', 'start', 'end'})

    def test_reel_uses_the_single_clip_name(self):
        put(os.path.join(self.folder, 'scenes.json'), json.dumps({'narration': 'Your cache fills up.'}).encode())
        self.assertEqual(self.go(self.folder, '--id', 'reel', '--yes')[0], 0)
        self.assertTrue(os.path.exists(self.adir('reel.mp3')) and os.path.exists(self.adir('reel.words.json')))

    def test_stand_in_clip_is_replaced_and_the_marker_cleaned(self):
        put(self.adir('s00-open.mp3'), b'standin')
        sha = self.rv.sha(self.adir('s00-open.mp3'))
        put(self.adir('STANDIN.txt'), f'note\ns00-open {sha}\n'.encode())
        self.assertEqual(self.go(self.folder, '--yes')[0], 0)
        self.assertFalse(os.path.exists(self.adir('STANDIN.txt')))
        self.assertTrue(get(self.adir('s00-open.mp3'), 'rb').startswith(FAKE_MP3))

    def test_unknown_existing_clip_is_never_overwritten_without_force(self):
        put(self.adir('s02-next.mp3'), b'paid real clip')
        code, out = self.go(self.folder, '--yes')
        self.assertEqual(code, 2); self.assertEqual(self.fake.log, []); self.assertIn('s02-next', out)
        self.assertEqual(self.go(self.folder, '--yes', '--force')[0], 0)

    # skip unchanged
    def test_unchanged_scenes_are_skipped_and_a_typo_buys_one_clip(self):
        self.assertEqual(self.go(self.folder, '--yes')[0], 0); self.assertEqual(len(self.fake.posts()), 3)
        code, out = self.go(self.folder, '--yes')
        self.assertEqual(code, 0); self.assertEqual(len(self.fake.posts()), 3); self.assertIn('nothing to generate', out)
        self.scenes['scenes'][2]['narration'] = 'Redis answers in 2.5 milliseconds.'; self.save()
        self.assertEqual(self.go(self.folder, '--yes')[0], 0)
        self.assertEqual(len(self.fake.posts()), 4); self.assertIn('milliseconds', self.fake.posts()[-1][2]['text'])

    def test_dry_run_after_generation_shows_only_the_changed_scene(self):
        self.go(self.folder, '--yes')
        self.scenes['scenes'][3]['narration'] = 'Read the whole article.'; self.save()
        _, out = self.go(self.folder)
        self.assertIn('s00-open: ', out); self.assertIn('unchanged', out)
        self.assertIn('to generate: 23 characters in 1 clips', out)

    # failure
    def test_stops_at_first_failure_keeps_finished_clips_and_never_retries(self):
        self.fake.fail_on_call = 2
        code, out = self.go(self.folder, '--yes')
        self.assertEqual(code, 1); self.assertEqual(len(self.fake.posts()), 2)      # no retry, no third scene
        self.assertTrue(os.path.exists(self.adir('s00-open.mp3')) and os.path.exists(self.adir('s00-open.words.json')))
        self.assertFalse(os.path.exists(self.adir('s02-next.mp3')))
        self.assertIn('HTTP 500', out); self.assertIn('not retried', out)
        self.fake.fail_on_call = None                                              # a later run buys only what is missing
        self.assertEqual(self.go(self.folder, '--yes')[0], 0); self.assertEqual(len(self.fake.posts()), 4)

    def test_timing_mismatch_keeps_the_paid_mp3_and_stops(self):
        orig = self.fake.srv.RequestHandlerClass.do_POST
        def bad(h):
            body = json.loads(h.rfile.read(int(h.headers['Content-Length']))); self.fake.log.append(('POST', h.path, body))
            h.reply(200, {'audio_base64': base64.b64encode(FAKE_MP3).decode(), 'alignment': alignment('different words')})
        self.fake.srv.RequestHandlerClass.do_POST = bad; self.addCleanup(setattr, self.fake.srv.RequestHandlerClass, 'do_POST', orig)
        code, out = self.go(self.folder, '--yes')
        self.assertEqual(code, 1); self.assertEqual(len(self.fake.posts()), 1)
        self.assertTrue(os.path.exists(self.adir('s00-open.mp3'))); self.assertFalse(os.path.exists(self.adir('s00-open.words.json')))
        code, out = self.go(self.folder, '--yes')                                  # the paid mp3 is not bought again
        self.assertEqual(code, 2); self.assertEqual(len(self.fake.posts()), 1)

    def test_dialogue_endpoint_and_its_character_limit(self):
        self.assertEqual(self.go(self.folder, '--yes', '--endpoint', 'dialogue')[0], 0)
        path, body = self.fake.posts()[0][1:]
        self.assertTrue(path.startswith('/v1/text-to-dialogue/with-timestamps'))
        self.assertEqual(body['inputs'][0]['voice_id'], 'Qm3vYqvY6yNUsbo2dIyn')
        self.scenes['scenes'][0]['narration'] = 'word ' * 500; self.save()
        self.assertEqual(self.go(self.folder, '--yes', '--endpoint', 'dialogue')[0], 2)

    # no key in any output
    def test_key_never_printed_on_errors(self):
        self.fake.post_status = 401
        code, out = self.go(self.folder, '--yes')
        self.assertEqual(code, 1); self.assertNotIn(KEY, out); self.assertNotIn('sk_fake', out); self.assertNotIn('echo', out)
        self.assertIn('HTTP 401', out); self.assertIn('quota_exceeded', out)
        self.rv.BASE = 'http://127.0.0.1:1'                                        # connection refused
        code, out = self.go(self.folder, '--yes')
        self.assertEqual(code, 1); self.assertNotIn(KEY, out)
        code, out = self.go('--check'); self.assertNotIn(KEY, out)

    def test_redactor_catches_a_key_in_any_text(self):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf): self.rv.say('oops ' + KEY)
        self.assertNotIn(KEY, buf.getvalue())

    # check
    def test_check_ok_prints_only_the_four_facts(self):
        code, out = self.go('--check')
        self.assertEqual(code, 0)
        self.assertIn('key accepted: yes', out); self.assertIn('voice request HTTP status: 200', out)
        self.assertIn('voice found: yes', out); self.assertIn('model eleven_v4 available: yes', out)
        self.assertEqual(self.fake.posts(), [])                                    # never a paid call
        for secret in (KEY, 'Secret Name', 'token_cost_factor', 'character'): self.assertNotIn(secret, out)
        self.assertTrue(all(e[0] == 'GET' for e in self.fake.log))

    def test_check_rejected_key(self):
        os.environ['ELEVENLABS_API_KEY'] = 'wrong_key_value'
        code, out = self.go('--check')
        self.assertEqual(code, 1); self.assertIn('key accepted: no', out); self.assertIn('HTTP status: 401', out)
        self.assertIn('voice found: no', out); self.assertNotIn('wrong_key_value', out)

    def test_check_names_a_missing_permission(self):
        self.fake.get_replies['models'] = (401, {'detail': {'status': 'missing_permissions',
                                                              'message': 'The API key you used is missing the permission models_read to execute this operation.'}})
        code, out = self.go('--check')
        self.assertEqual(code, 1); self.assertIn('key accepted: yes', out)
        self.assertIn('permission missing for the models call: models_read', out); self.assertIn('voice found: yes', out)

    def test_check_voice_missing_and_model_missing(self):
        self.fake.get_replies['voice'] = (404, {'detail': {'status': 'voice_not_found'}})
        self.fake.get_replies['models'] = (200, [{'model_id': 'eleven_v3'}])
        code, out = self.go('--check')
        self.assertEqual(code, 1); self.assertIn('voice found: no', out); self.assertIn('model eleven_v4 available: no', out)

    def test_no_key_in_the_source_or_the_workflow(self):
        for f in ('real_voice.py', 'test_real_voice.py'):
            self.assertIsNone(re.search(r'sk_[A-Za-z0-9]{20,}', get(os.path.join(HERE, f)).replace(KEY, '')))


if __name__ == '__main__':
    unittest.main()
