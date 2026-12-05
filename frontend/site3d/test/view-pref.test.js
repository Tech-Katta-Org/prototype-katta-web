// 3D is the default: the only reasons to start in 2D are less motion asked for and the reader's own choice (view-pref.js, world-lazy.js).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map(), session = new Map();
const mk = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
globalThis.localStorage = mk(store); globalThis.sessionStorage = mk(session);
let reduced = false;
globalThis.matchMedia = () => ({ matches: reduced });
Object.defineProperty(globalThis, 'navigator', { value: { hardwareConcurrency: 4, deviceMemory: 4, connection: { saveData: true } }, configurable: true });
globalThis.innerWidth = 390;
const { whyNotAuto, setView2d, view2d } = await import('../scripts/world-lazy.js');

test('a weak phone with Data Saver and a stored slow-frames flag still starts 3D by itself', () => {
  store.set('tk-r3d-q', '2');
  assert.equal(whyNotAuto(), '');
});
test('Try it in 2D is remembered in one key, and the canvas and Replay keys follow', () => {
  setView2d(true);
  assert.equal(store.get('tk-view-2d'), '1'); assert.equal(store.get('tk-design-view'), '2d'); assert.equal(store.get('tk-replay-view'), '2d');
  assert.equal(view2d(), true); assert.equal(whyNotAuto(), 'view-2d'); assert.equal(whyNotAuto({ ignore2d: true }), '');
  setView2d(false);
  assert.equal(store.has('tk-view-2d'), false); assert.equal(store.get('tk-design-view'), '3d'); assert.equal(whyNotAuto(), '');
});
test('reduced motion keeps 3D waiting until the reader taps Try it in 3D', () => {
  reduced = true;
  assert.equal(whyNotAuto(), 'reduced-motion');
  session.set('tk-3d-played', '1');
  assert.equal(whyNotAuto(), '');
});
