// Ported from tech.katta.cc's world-lazy.js (FRONTEND.md 5). The 3D engine, loaded when it is wanted, not when the page opens. world.js pulls in three.js
// (about 160 KB gzip) and, once it draws, keeps a phone's main thread busy, so the main bundle never imports world.js; pages import createWorld from here. It answers at once with a
// world that keeps what the page tells it (the system, the state, the camera, the labels) and replays it on the real engine the moment that arrives, so the callers
// (story.js, the pages) did not have to change. Until then the stage shows its poster: an image of the same scene, already drawn.
//
// 3D is the default everywhere (owner, 2026-11-29). It starts in 2D only when:
//   · the browser cannot draw WebGL, or the WebGL context is lost;
//   · the reader chose 2D ("Try it in 2D", remembered in tk-view-2d, view-pref.js);
//   · the reader asked for less motion (prefers-reduced-motion: an accessibility setting, so 3D waits for a tap there).
// A weak phone or Data Saver does not stop it any more: world.js starts those at a lighter quality level instead.
//
// When the engine loads (the trade-off, measured in e2e/perf-first-view.spec.ts):
//   · reading the page comes first: nothing loads before the first view is painted (IDLE_AT, then an idle moment), so a tap on a link in the first moments is answered;
//   · sooner when the reader asks for it: a tap on the picture, or the first scroll of a page that is a scroll story (the scroll is what drives it: it starts at once);
//   · a card that scrolls into view (a list's preview, an article's figure) loads it then, never before it can be seen.
// On the 3D scene a "Try it in 2D" button gives the context back and shows the flat picture; in 2D, "Try it in 3D" brings it back.
const IDLE_AT = 4000; // ms after the navigation started: the earliest the engine starts by itself (FRONTEND.md 3.3: 4 s idle), so the first view and a tap in its first seconds are never slowed by the engine's parsing
const PLAY_KEY = 'tk-3d-played';
import { view2d, setView2d } from './view-pref.js';
export { view2d, setView2d };

export const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
/** why this visit should not start 3D by itself ('' when it can); the two reasons are less motion asked for, and a reader who chose 2D */
export function whyNotAuto({ ignore2d = false } = {}) {
  if (reducedMotion()) { try { if (sessionStorage.getItem(PLAY_KEY)) return ''; } catch { /* storage blocked */ } return 'reduced-motion'; } // "Try it in 3D" on one page: the other pages follow for this visit
  if (!ignore2d && view2d()) return 'view-2d';
  return '';
}

let engine = null; // the import, once started (world.js and three.js are fetched once for the whole visit)
// A plain dynamic import: Vite splits world.js and three.js into their own chunk, so nothing here is in the main bundle, and the
// chunk's own imports are requested together by the browser's modulepreload that Vite writes for it.
const loadEngine = () => engine || (engine = import('./world.js'));
let probed = null;
/** can this browser draw WebGL at all (a throw-away canvas, once, only when 3D is about to start) */
function hasWebGL() {
  if (probed === null) { try { const c = document.createElement('canvas'); probed = !!(c.getContext('webgl2') || c.getContext('webgl')); c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { probed = false; } }
  return probed;
}

// Runs fn once the first view has had IDLE_AT ms and the browser is idle, so loading the engine never competes with reading the page.
const afterFirstView = (fn) => {
  // waits out IDLE_AT, then an idle moment: the engine must never compete with reading the first view
  const go = () => { const left = IDLE_AT - performance.now(); if (left > 0) setTimeout(go, left); else if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 4000 }); else setTimeout(fn, 200); };
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
};

/**
 * createWorld(canvas, overlay, { reduced, still, label, start, button, allow2d, host, onFlat })  →  the same object world.js gives, plus ready, canvas, play(), onReady(fn)
 *   start: 'idle' (default; the stage the page is about) · 'visible' (a card: when it scrolls into view) · 'scroll' (a scroll story: also on the first scroll) · 'manual'
 *   button: false for a decorative card (aria-hidden): it gets no buttons; where 3D is off it only calls onFlat(true)
 *   allow2d: false where the reader's 2D choice must not be followed
 *   host: the element that carries data-three (poster | loading | on | none); default the canvas's parent. A host matching .stage gets its buttons pinned to the screen
 *   onFlat(on): the page's flat look (the 2D figure) goes on (true: no WebGL, 2D chosen, less motion, context lost) or off (false: "Try it in 3D" was pressed)
 */
export function createWorld(canvas, overlay, opts = {}) {
  const { start = 'idle', label = '', button = true, allow2d = true } = opts;
  let cv = canvas; // the canvas changes when the live 3D is given back: a canvas whose context was released cannot draw again
  const host = opts.host || canvas.parentElement; // the element that carries data-three and decides where the buttons go (a stage may hold the canvas one level down)
  if (label) { cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', label); }
  let real = null, dead = false, started = false, failed = false, btn = null, io = null, chose2d = false; const ready = [], undo = [];
  const kept = { system: null, state: null, camera: null, band: null, top: null, minX: null, mode: null, pick: null };
  // the host's data-three tells the page's CSS which picture to show (poster, loading, on, none)
  const setHost = (s) => { if (host) host.dataset.three = s; };
  // every page that uses a button has a flat look of its own (the 2D figure), so the button is offered wherever it may be
  const can2d = () => !!(host && allow2d && button);
  // the page learns about the flat look through one callback (true: show the 2D figure, false: the 3D is coming back), so the page, not this file, owns what "flat" looks like
  const flat = (on) => { opts.onFlat?.(on); };
  const why = whyNotAuto({ ignore2d: !allow2d });
  setHost('poster');

  // the browser took the graphics context (a phone short of memory): the flat picture, for this visit only
  const onLost = (e) => { e.preventDefault?.(); if (real) back2d(); }; // the browser took the graphics context (a phone short of memory): the flat picture, for this visit only
  const run = async (asked = false) => { // asked: the reader asked for it (a scroll, a tap): its files are requested all at once
    if (started || dead) return; started = true;
    chose2d = false;
    btn?.remove(); btn = null; undo.forEach((f) => f()); undo.length = 0; setHost('loading');
    try {
      if (!hasWebGL()) throw new Error('no webgl');
      const m = await loadEngine();
      if (dead) return;
      real = m.createWorld(cv, overlay, { reduced: opts.reduced, still: opts.still }) || null;
      if (!real) throw new Error('no world');
    } catch { failed = true; setHost('none'); flat(true); return; }
    cv.addEventListener('webglcontextlost', onLost);
    // what the page said so far, in the order it matters; the camera is set where it was (no flight from the default)
    if (kept.system) real.setSystem(kept.system.a, kept.system.o);
    if (kept.state) real.setState(kept.state.a, kept.state.o);
    if (kept.band !== null) real.setLabelBand(kept.band);
    if (kept.top !== null) real.setLabelTop(kept.top);
    if (kept.minX !== null) real.setLabelMinX(kept.minX);
    if (kept.mode !== null) real.setLabelMode(kept.mode);
    if (kept.pick) real.onPick(kept.pick);
    if (kept.camera) real.setCamera(kept.camera.a, { ...(kept.camera.o || {}), instant: true });
    setHost('on'); if (can2d()) offer2d(); ready.splice(0).forEach((f) => f(real));
  };

  /** a start nobody asked for (idle time, coming into view): skipped once the reader has chosen the flat picture */
  const autoRun = () => { if (!chose2d) run(); };
  // one switch button at a time, pinned to the screen on a full-screen stage so the words never cover it
  const put = (text, aria, cls, onClick) => {
    if (!host || btn) return;
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'play3d' + cls; btn.textContent = text; btn.setAttribute('aria-label', aria);
    btn.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    // a full-screen stage (the landing, an article story) sits behind the words, so its button is pinned to the screen, above them;
    // Home's button stays in the corner of its figure, so it never covers the cards and lists under it (2026-12-05 review)
    if (host.matches('.stage')) { btn.classList.add('pin'); document.body.appendChild(btn); } else host.appendChild(btn);
  };
  /** "Try it in 3D": where the 3D is off (the reader chose 2D, or asked for less motion) */
  const offer3d = () => put('Try it in 3D', 'Try it in 3D: draw this scene live', '', () => {
    setView2d(false); try { sessionStorage.setItem(PLAY_KEY, '1'); } catch { /* storage blocked */ }
    flat(false); started = false; run();
  });
  /** "Try it in 2D": on the live scene */
  const offer2d = () => put('Try it in 2D', 'Try it in 2D: show the flat picture and stop the 3D', ' to2d', () => { setView2d(true); back2d(); });
  /** give the graphics context back and show the flat picture (the poster) */
  function back2d() {
    btn?.remove(); btn = null;
    cv.removeEventListener('webglcontextlost', onLost);
    if (real) { try { real.destroy(); } catch { /* gone */ } real = null; }
    const fresh = cv.cloneNode(false); cv.replaceWith(fresh); cv = fresh; // the old canvas keeps its released context; a new one is made if 3D is asked for again
    started = false; chose2d = true; // a start still waiting (the idle-time one) must not bring the 3D back over the reader's choice
    setHost('poster'); flat(true); if (button) offer3d(); // the page swaps its flat look in (the 2D figure) and the button brings the 3D back
  }

  // 3D stays off only where a reason says so; a button brings it back where there is a flat picture to show meanwhile
  if (start === 'manual' || why === 'reduced-motion' || (why && can2d())) {
    if (button) { if (start !== 'manual') flat(true); offer3d(); } else { setHost('none'); flat(true); }
  } else if (why) { setHost('none'); flat(true); }
  else if (start === 'visible') {
    if (typeof IntersectionObserver === 'undefined') afterFirstView(autoRun);
    else { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); afterFirstView(autoRun); } }, { rootMargin: '200px' }); io.observe(host || cv); }
  } else {
    afterFirstView(autoRun);
    if (start === 'scroll') {
      // the reader scrolls: a scroll story needs the 3D now, not at IDLE_AT
      const onScroll = () => { if (scrollY > 40) { removeEventListener('scroll', onScroll); run(true); } }; // the reader scrolls: the story needs the 3D now, not at IDLE_AT (run only starts the import; the work comes when it arrives)
      addEventListener('scroll', onScroll, { passive: true }); undo.push(() => removeEventListener('scroll', onScroll));
    }
    // a press on the picture asks for it at once
    const press = () => run(true); cv.addEventListener('pointerdown', press, { once: true }); undo.push(() => cv.removeEventListener('pointerdown', press));
  }

  // remembers what the page said so the engine can replay it the moment it arrives, and forwards it at once if it is already there
  const keep = (k) => (a, o) => { kept[k] = { a, o }; real?.[{ system: 'setSystem', state: 'setState', camera: 'setCamera' }[k]](a, o); };
  // the same framing as the engine's, computed from the kept system, so a page can place its first camera before the engine exists
  const frame = (pad = 1) => {
    if (real) return real.frame(pad);
    const ps = Object.values(kept.system?.a?.parts || {});
    if (!ps.length) return { t: [0, 0], dist: 30 };
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of ps) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    return { t: [(x0 + x1) / 2, (z0 + z1) / 2], dist: (Math.max(x1 - x0, z1 - z0, 4) * 2.2 + 12) * pad };
  };
  const api = {
    get ready() { return !!real; }, get failed() { return failed; }, get lazy() { return true; }, get canvas() { return cv; },
    play: run, onReady: (fn) => { if (real) fn(real); else ready.push(fn); },
    setSystem: keep('system'), setState: keep('state'), setCamera: keep('camera'), frame,
    setLabelBand: (y) => { kept.band = y; real?.setLabelBand(y); }, setLabelTop: (v) => { kept.top = v; real?.setLabelTop(v); },
    setLabelMinX: (v) => { kept.minX = v; real?.setLabelMinX(v); }, setLabelMode: (m) => { kept.mode = m; real?.setLabelMode(m); },
    onPick: (cb) => { kept.pick = cb; real?.onPick(cb); },
    pickAt: (...a) => (real ? real.pickAt(...a) : null), groundAt: (...a) => (real ? real.groundAt(...a) : null),
    getCamera: () => (real ? real.getCamera() : { ...(kept.camera?.a || {}), t: [...(kept.camera?.a?.t || [0, 0])] }),
    screenOf: (id) => (real ? real.screenOf(id) : null), snapshot: (w) => (real ? real.snapshot?.(w) : null),
    destroy() { dead = true; io?.disconnect(); undo.forEach((f) => f()); btn?.remove(); cv.removeEventListener('webglcontextlost', onLost); if (real) { try { real.destroy(); } catch { /* gone */ } real = null; } setHost('poster'); },
  };
  return api;
}
