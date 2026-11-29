// A scroll story: the scroll drives the animation, then the words take over.
// Step 0 is the opening (a normal screen). Every later step is a tall section in two phases:
//   1. while the section scrolls into place (its top travels from the bottom of the screen to the top), the 3D world
//      plays the change from the previous step to this one: the camera travels, new parts rise one by one, colours
//      blend. The scene is centre stage and the old words have scrolled away. Scroll back and it plays backwards.
//   2. then the section is pinned: the words fade in and the scene slides aside to make room. They stay while you
//      read, and leave as the next section starts its own animation.
// Nothing runs on a timer: where you are on the page is where the animation is.
import { createWorld } from './world-lazy.js';
import { layout } from './sim.js';

// How tightly the picture follows the scroll. The scroll position already drives the camera and the blend, so the picture should be where the finger (or an iOS momentum
// scroll) is, not trailing behind it and catching up after: a short ease (about 100 ms to close 90%) only smooths the steps of a mouse wheel. It was 7 and 9, a rubber band of
// about 0.4 s that made every scroll look late.
export const CAM_RATE = 24, STATE_RATE = 24;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const lerpCam = (a, b, k) => ({ t: [lerp(a.t[0], b.t[0], k), lerp(a.t[1], b.t[1], k)], dist: lerp(a.dist, b.dist, k), az: lerp(a.az, b.az, k), el: lerp(a.el, b.el, k), sx: lerp(a.sx, b.sx, k), sy: lerp(a.sy, b.sy, k), phoneSy: lerp(a.phoneSy, b.phoneSy, k) });

/** the camera that frames a design (the world measures it; we keep our own copy so the scroll can blend) */
/** a step's 3D system: a hand-built one (step.system) or the layout of a simulator design (step.design) */
const sysOf = (step) => step.system || layout(step.design);

function frameOf(step) {
  const ps = Object.values(sysOf(step).parts);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of ps) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const span = Math.max(x1 - x0, z1 - z0, 4);
  return { t: [(x0 + x1) / 2, (z0 + z1) / 2], dist: span * 2.2 + 12 };
}

export function mountStory(root, steps, { reduced, onStep, intro = false, label = '', start = 'scroll', to2d } = {}) {
  const stage = root.querySelector('.stage');
  const canvas = stage.querySelector('canvas'), overlay = stage.querySelector('.overlay');
  let world = null;
  try { world = createWorld(canvas, overlay, { reduced, label, start, to2d, onFail: () => root.classList.add('flat') }); } catch { world = null; }
  root.classList.toggle('flat', !world);
  const els = [...root.querySelectorAll('[data-step]')];
  // every step after the opening: pin its words so they can wait for the animation
  els.forEach((el, i) => {
    if (i === 0) return;
    el.classList.add('scrub');
    const pin = document.createElement('div'); pin.className = 'pin';
    const card = document.createElement('div'); card.className = 'card'; // the words' panel (glass on phones)
    while (el.firstChild) card.appendChild(el.firstChild);
    pin.appendChild(card); el.appendChild(pin);
  });

  // each step's two cameras: centre stage (while it animates) and aside (while you read)
  const cams = steps.map((s) => {
    const f = frameOf(s), c = s.cam || {};
    const base = { t: c.t || f.t, dist: (c.dist || f.dist) * (c.zoom || 1) * (innerWidth <= 760 ? (c.phoneZoom || 1) : 1), az: c.az ?? 42, el: c.el ?? 30, phoneSy: c.phoneSy ?? 0.2 };
    const side = c.side !== false;
    // centre: the system is the focus while the scroll plays the change (closer, centre stage);
    // aside: the words are the focus while you read (further away, to the side, faded by --read in app.css)
    // hold: one shot per chapter (owner: "it appears as if the animation is just zooming in and out"): the camera
    // travels to the chapter's own target and angle, and keeps its distance while the words come in
    if (c.hold) return { centre: { ...base, phoneSy: base.phoneSy, sx: c.cx ?? (side ? 0.5 : 0.5), sy: c.sy ?? 0.55 }, aside: { ...base, phoneSy: base.phoneSy, sx: side ? (c.sx ?? 0.74) : 0.5, sy: c.sy ?? 0.55 }, side };
    return { centre: { ...base, dist: base.dist * 0.86, phoneSy: c.side === false ? base.phoneSy : 0.48, sx: c.cx ?? 0.5, sy: c.sy ?? (side ? 0.52 : 0.6) }, aside: { ...base, dist: base.dist * 1.18, sx: side ? (c.sx ?? 0.7) : 0.5, sy: c.sy ?? 0.54 }, side };
  });

  let sysKey = '';
  function system(key, design) { if (key !== sysKey && world) { sysKey = key; world.setSystem(design); } }
  const union = (a, b) => { const A = sysOf(a), B = sysOf(b); return { parts: { ...A.parts, ...B.parts }, paths: { ...A.paths, ...B.paths } }; };

  let tops = null;
  const measure = () => { const y = scrollY; tops = els.map((el) => el.getBoundingClientRect().top + y); };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { tops = null; onScroll(); }) : null; ro?.observe(root); ro?.observe(document.documentElement);
  // style writes only when the value changed: an unchanged custom property still makes the browser check what it affects
  const setVar = (el, name, v) => { const key = `__${name}`; if (el[key] !== v) { el[key] = v; el.style.setProperty(name, v); } };
  let raf = 0, lastStep = -1;
  function update() {
    raf = 0;
    const vh = innerHeight;
    // which step is animating or showing: the last one whose section has started to come in
    let i = 0, a = 1, t = 1;
    // where each section is comes from a cache of their page positions (measured when the page's size changes), never from a layout read per frame: asking the browser for
    // a section's box right after the style writes of the last frame made it lay the page out again on every scroll frame
    if (!tops) measure();
    const sy = scrollY;
    for (let k = 1; k < els.length; k++) {
      const top = tops[k] - sy;
      if (top < vh) { i = k; a = clamp((vh - top) / (vh * 1.0)); t = clamp((vh * 0.22 - top) / (vh * 0.42)); }
    }
    root.classList.toggle('at-hero', i === 0);
    world?.setLabelBand?.(0.94); // labels fade out with --read once the words come in
    if (i === 0) { a = 1; t = 1; if (introRaf && lastStep <= 0) { lastStep = 0; onStep?.(0, 0, 1); return; } }
    // the words: hidden while the scene animates, then in
    // the incoming words rise from the bottom of the screen as you scroll (eased, --t); the outgoing words lift away
    // and fade (--o) while the next chapter's scene plays. Both follow the scroll, both ways.
    els.forEach((el, k) => {
      if (k === 0) return;
      const tin = k === i ? ease(t) : k < i ? 1 : 0, out = k === i - 1 ? clamp((a - 0.35) * 2.4) : k < i - 1 ? 1 : 0;
      setVar(el, '--t', tin.toFixed(3)); setVar(el, '--o', out.toFixed(3));
      const live = k === i && t > 0.5; if (el.__live !== live) { el.__live = live; el.classList.toggle('live', live); }
    });
    if (world) {
      const cur = steps[i], prev = steps[Math.max(0, i - 1)];
      if (i > 0 && a < 1) {
        // phase 1: from the previous step to this one, driven by the scroll
        const m = ease(a);
        system(`u${i}`, union(prev, cur));
        const before = sysOf(prev).parts, after = sysOf(cur).parts;
        const reveal = {};
        const fresh = Object.keys(after).filter((id) => !before[id]).sort((p, q) => after[p].x - after[q].x || after[p].z - after[q].z);
        const gap = Math.min(0.09, 0.45 / Math.max(1, fresh.length));
        fresh.forEach((id, n) => { reveal[id] = clamp((a - 0.15 - n * gap) / 0.35); });
        for (const id of Object.keys(before)) if (!after[id]) reveal[id] = 1 - clamp(a / 0.5);
        world.setState({ ...cur.state, avoid: 0 }, { from: prev.state, mix: m, reveal, rate: STATE_RATE });
        world.setCamera(lerpCam(cams[i - 1].side ? cams[i - 1].aside : cams[i - 1].centre, cams[i].centre, m), { rate: CAM_RATE });
        setVar(world?.canvas || canvas, '--side', ((1 - m) * (cams[i - 1].side && i - 1 > 0 ? 1 : 0)).toFixed(3));
        // the system comes forward as soon as the scroll starts the change
        setVar(stage, '--read', (i - 1 > 0 ? 1 - clamp(a / 0.25) : 0).toFixed(3));
      } else {
        // phase 2: this step, while its words come in; the scene slides aside
        system(`s${i}`, sysOf(cur));
        const k = i === 0 ? 0 : ease(t), side = cams[i].side && i > 0;
        world.setState({ ...cur.state, avoid: side && k > 0.5 ? 0.47 : 0 }, { rate: STATE_RATE });
        world.setCamera(i === 0 ? cams[0].centre : lerpCam(cams[i].centre, cams[i].aside, k), { rate: CAM_RATE });
        setVar(world?.canvas || canvas, '--side', (side ? k : 0).toFixed(3));
        setVar(stage, '--read', k.toFixed(3));
      }
    }
    const frac = i === 0 ? 0 : i - 1 + (a < 1 ? a * 0.5 : 0.5 + t * 0.5);
    if (i !== lastStep || true) onStep?.(i, frac, t);
    lastStep = i;
  }
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', onScroll, { passive: true });
  const onResize = () => { tops = null; onScroll(); };
  addEventListener('resize', onResize);
  addEventListener('load', () => { tops = null; onScroll(); }, { once: true });
  if (world) { system('s0', sysOf(steps[0])); world.setState(steps[0].state); world.setCamera(cams[0].centre, { instant: true }); }
  let introRaf = 0;
  const startIntro = () => {
    if (!(world && intro && !reduced) || lastStep > 0) return;
    const order = Object.entries(sysOf(steps[0]).parts).sort((a, b) => a[1].x - b[1].x || a[1].z - b[1].z).map(([id]) => id);
    const t0 = performance.now();
    const tick = (now) => {
      if (lastStep > 0) { introRaf = 0; return; } // the reader has scrolled on: the story takes over
      const t = (now - t0) / 1000, reveal = {};
      order.forEach((id, k) => { reveal[id] = clamp((t - 0.15 - k * 0.13) / 0.45); });
      world.setState(steps[0].state, { reveal, rate: 12 });
      if (t < 0.6 + order.length * 0.13) introRaf = requestAnimationFrame(tick); else { introRaf = 0; world.setState(steps[0].state); }
    };
    tick(t0);
  };
  // the opening builds itself: parts rise out of the floor one by one, from the users to the database (when the engine has arrived: until then the page shows its poster)
  if (world?.lazy) world.onReady(startIntro); else startIntro();
  update();
  return { world, destroy() { cancelAnimationFrame(raf); cancelAnimationFrame(introRaf); removeEventListener('scroll', onScroll); removeEventListener('resize', onResize); ro?.disconnect(); world?.destroy(); } };
}

/** the stage markup (sticky, spans the story) */
export const stageHtml = (extra = '', poster = '') => `<div class="stage-wrap"><div class="stage">${posterHtml(poster)}<canvas></canvas><div class="overlay" aria-hidden="true"></div><div style="display:contents" aria-hidden="true">${extra}</div></div></div>`;

// The poster: the scene as an image, in the theme and size of the screen. The stage shows it from the first paint (it is what the first view paints biggest, so it is fetched
// first); the live 3D takes over when the engine has loaded (world-lazy.js sets data-three on the stage). Made by posters/make-posters.mjs.
const posterSrc = (name, size) => `/3d/posters/${name}-${document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'}-${size}.webp`;
export const posterHtml = (name) => (name ? `<picture class="poster-pic"><source media="(max-width: 760px)" srcset="${posterSrc(name, 'phone')}"><img class="poster" data-poster="${name}" src="${posterSrc(name, 'wide')}" width="1280" height="720" alt="" aria-hidden="true" fetchpriority="high" decoding="async"></picture>` : '');
/** the theme switch changes the poster too, while it is what is showing */
export function followTheme(root) {
  const img = root.querySelector('img.poster'); if (!img) return () => {};
  const mo = new MutationObserver(() => { const n = img.dataset.poster; img.src = posterSrc(n, 'wide'); const s = img.previousElementSibling; if (s) s.srcset = posterSrc(n, 'phone'); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => mo.disconnect();
}
