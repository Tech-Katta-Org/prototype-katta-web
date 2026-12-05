// The 3D engine, loaded when it is wanted, not when the page opens. world.js pulls in three.js (676 KB) and, once it draws, keeps the phone's main thread busy
// (a budget phone at 4x CPU: 5 to 7 s of blocking in the first view). So no page imports world.js any more; they import createWorld from here. It answers at once with a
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
//   · its files are downloaded (not run) as soon as the page has loaded, so that start waits for the work, not the network, and they are then requested all at once (warmEngine, loadEngine);
//   · a card that scrolls into view (a list's preview, an article's figure) loads it then, never before it can be seen.
// On the 3D scene a "Try it in 2D" button gives the context back and shows the flat picture; in 2D, "Try it in 3D" brings it back.
const IDLE_AT = 6000; // (tried 2500: LCP unchanged and 3D live at 4.2 s instead of 7.9 s, but the engine's parsing then lands inside perf-first-view's 6 s blocking window, 1.9 s of it; kept) ms after the navigation started: the earliest the engine starts by itself (a tap in the first seconds is answered, nothing competes with the first view)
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
// world.js and every module it imports. When the reader asks for the 3D (a scroll of a scroll story, a tap on the
// picture), all of them are requested together, so they arrive in one round trip instead of a chain (world.js first, then
// three.js and the rest once it has been read). The start at IDLE_AT keeps the chain: it lands later, after the first view.
const ENGINE_FILES = ['./world.js', './vendor/three.module.min.js', './vendor/RoomEnvironment.js', './palette.js', './quality.js', './feedback-hold.js']
  .map((f) => new URL(f, import.meta.url).href);
const loadEngine = (asked) => {
  if (engine) return engine;
  if (asked) for (const href of ENGINE_FILES.slice(1)) {
    const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = href; document.head.appendChild(l); // fetched and parsed now; run when world.js asks
  }
  return (engine = import('./world.js'));
};
// The engine's files, downloaded once the page has loaded but not run (fetch only fills the cache: nothing is parsed, so
// the first view costs the same). A reader who scrolls at once then waits for the engine to start, not for 690 KB
// (173 KB compressed) to arrive. Every browser, Safari included (it has no rel=prefetch).
let warmed = false;
function warmEngine() {
  if (warmed) return; warmed = true;
  const go = () => { if (!engine) for (const href of ENGINE_FILES) fetch(href, { priority: 'low', credentials: 'same-origin' }).catch(() => {}); };
  if (document.readyState === 'complete') setTimeout(go, 0); else addEventListener('load', () => setTimeout(go, 0), { once: true });
}
let probed = null;
/** can this browser draw WebGL at all (a throw-away canvas, once, only when 3D is about to start) */
function hasWebGL() {
  if (probed === null) { try { const c = document.createElement('canvas'); probed = !!(c.getContext('webgl2') || c.getContext('webgl')); c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { probed = false; } }
  return probed;
}

// (Tried: fetching the engine's files with modulepreload 1.5 s after load, so the first scroll would not wait for the network. The browser's compile of 676 KB then fell
// inside the first view's blocking window (perf-first-view), so the engine is fetched only when it is started.)
const afterFirstView = (fn) => {
  const go = () => { const left = IDLE_AT - performance.now(); if (left > 0) setTimeout(go, left); else if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 4000 }); else setTimeout(fn, 200); };
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
};

/**
 * createWorld(canvas, overlay, { reduced, still, label, start, button, allow2d, to2d, onFail, onRestore })  →  the same object world.js gives, plus ready, canvas, play(), onReady(fn)
 *   start: 'idle' (default; the stage the page is about) · 'visible' (a card: when it scrolls into view) · 'scroll' (a scroll story: also on the first scroll) · 'manual'
 *   button: false for a decorative card (aria-hidden): it gets no buttons; where 3D is off it shows its flat look (onFail)
 *   allow2d: false where there is no flat look at all (the simulator): the reader's 2D choice is not followed there
 *   to2d: the page's own flat version, run when "Try it in 2D" is pressed (an article story turns to Text reading); without it, the stage's poster is the 2D view
 *   onRestore: the page undoes its flat look when "Try it in 3D" is pressed
 */
export function createWorld(canvas, overlay, opts = {}) {
  const { start = 'idle', label = '', button = true, allow2d = true } = opts;
  let cv = canvas; // the canvas changes when the live 3D is given back: a canvas whose context was released cannot draw again
  const host = canvas.parentElement;
  if (label) { cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', label); }
  let real = null, dead = false, started = false, failed = false, btn = null, io = null, chose2d = false; const ready = [], undo = [];
  const kept = { system: null, state: null, camera: null, band: null, top: null, minX: null, mode: null, pick: null };
  const setHost = (s) => { if (host) host.dataset.three = s; };
  const can2d = () => !!(host && allow2d && button && (opts.to2d || host.querySelector('img.poster')));
  const why = whyNotAuto({ ignore2d: !allow2d });
  setHost('poster');

  const onLost = (e) => { e.preventDefault?.(); if (real) back2d(); }; // the browser took the graphics context (a phone short of memory): the flat picture, for this visit only
  const run = async (asked = false) => { // asked: the reader asked for it (a scroll, a tap): its files are requested all at once
    if (started || dead) return; started = true;
    chose2d = false;
    btn?.remove(); btn = null; undo.forEach((f) => f()); undo.length = 0; setHost('loading');
    try {
      if (!hasWebGL()) throw new Error('no webgl');
      const m = await loadEngine(asked === true);
      if (dead) return;
      real = m.createWorld(cv, overlay, { reduced: opts.reduced, still: opts.still }) || null;
      if (!real) throw new Error('no world');
    } catch { failed = true; setHost('none'); opts.onFail?.(); return; }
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
    opts.onRestore?.(); started = false; run();
  });
  /** "Try it in 2D": on the live scene */
  const offer2d = () => put('Try it in 2D', 'Try it in 2D: show the flat picture and stop the 3D', ' to2d', () => { setView2d(true); if (opts.to2d) opts.to2d(); else back2d(); });
  /** give the graphics context back and show the flat picture (the poster) */
  function back2d() {
    btn?.remove(); btn = null;
    cv.removeEventListener('webglcontextlost', onLost);
    if (real) { try { real.destroy(); } catch { /* gone */ } real = null; }
    const fresh = cv.cloneNode(false); cv.replaceWith(fresh); cv = fresh; // the old canvas keeps its released context; a new one is made if 3D is asked for again
    started = false; chose2d = true; // a start still waiting (the idle-time one) must not bring the 3D back over the reader's choice
    if (host?.querySelector('img.poster')) { setHost('poster'); if (button) offer3d(); } else { failed = true; setHost('none'); opts.onFail?.(); } // no poster (the simulator): its own flat look
  }

  // 3D stays off only where a reason says so; a button brings it back where there is a flat picture to show meanwhile
  if (start === 'manual' || (why === 'reduced-motion') || (why && can2d())) { if (button) offer3d(); else { setHost('none'); opts.onFail?.(); } }
  else if (why) { setHost('none'); opts.onFail?.(); }
  else if (start === 'visible') {
    if (typeof IntersectionObserver === 'undefined') afterFirstView(autoRun);
    else { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); afterFirstView(autoRun); } }, { rootMargin: '200px' }); io.observe(host || cv); }
  } else {
    afterFirstView(autoRun);
    warmEngine();
    if (start === 'scroll') {
      const onScroll = () => { if (scrollY > 40) { removeEventListener('scroll', onScroll); run(true); } }; // the reader scrolls: the story needs the 3D now, not at IDLE_AT (run only starts the import; the work comes when it arrives)
      addEventListener('scroll', onScroll, { passive: true }); undo.push(() => removeEventListener('scroll', onScroll));
    }
    // a press on the picture asks for it at once
    const press = () => run(true); cv.addEventListener('pointerdown', press, { once: true }); undo.push(() => cv.removeEventListener('pointerdown', press));
  }

  const keep = (k) => (a, o) => { kept[k] = { a, o }; real?.[{ system: 'setSystem', state: 'setState', camera: 'setCamera' }[k]](a, o); };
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
