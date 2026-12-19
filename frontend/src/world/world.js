// world: the 3D engine, ported from tech.katta.cc's site3d/scripts/world.js (FRONTEND.md 5.2). It is the only file that imports three.js, and
// nothing imports it directly: world-lazy.js loads it on demand, so the first view ships without the 3D code (FRONTEND.md 10).
// A system is data: parts { id: { kind, x, z, name, layers } } and paths { id: [from, to] }. setSystem() adds parts that are new
// (they rise out of the floor), removes parts that are gone (they sink), and keeps the rest where they are. setState() colours
// them (alert = coral and pulsing, warn = amber, ok = green, dim, hidden), sets labels and the request speed; setCamera() glides the
// camera. Labels are HTML pills laid over the canvas (crisp at any zoom). createWorld returns null without WebGL; pages then show
// the 2D drawing.
// Ported as it is, minus the Report-screenshot hooks (this site has no Report button). It keeps tech.katta.cc's compact style so a later
// diff against that file stays readable.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { kindColours } from './palette.js'
import { parseQuality, newWatch, judge, startQuality, pixelRatioFor } from './quality.js'
import { SETTINGS_EVENT, SETTINGS_KEY, qualityLevel, readSettings } from '../settings.js'
import { uiScale } from '../scale.js'

// Tech Katta's own look: soft matte models, one pastel per kind of part, taken from the app's six section colours
// (sky, lilac, peach, mint, lemon, rose), with marigold indicator lights. Status: a coral-red glow when a part fails,
// amber when it is busy; a healthy part keeps its own colour and gets a green halo.
// why: Scene colours per theme: the floor, grid, shadows and path dots follow the page theme so the 3D sits on the page instead of looking pasted on.
const PALETTE = {
  light: { page: '#FAF8F5', grid: '#3A3550', gridOp: 0.05, shadow: 0.14, blockE: '#000000', blockEI: 0, path: '#3A3550', pathOp: 0.32, dot: '#2F4BB3', hemi: 1.05, sun: 1.15, ground: '#ece6f2', led: '#FFC233' },
  dark: { page: '#121218', grid: '#EDEAF5', gridOp: 0.045, shadow: 0.38, blockE: '#000000', blockEI: 0, path: '#EDEAF5', pathOp: 0.28, dot: '#A9BCFF', hemi: 0.95, sun: 1.0, ground: '#1d1a26', led: '#FFC233' },
};
// why: One look per status, so a failing part is coral everywhere and 'amber' always means busy; the story and the canvas overlays share it.
const TONE = {
  alert: { c: '#F23B3B', e: '#D92626', ei: 0.4, edge: '#9E1414', glow: '#EF3B3B', dot: '#E5383B' },
  warn: { e: '#F5A524', ei: 0.05, glow: '#F5A524', dot: '#D98A00' },
  ok: { e: '#2FA36B', ei: 0.06, glow: '#2FA36B', dot: '#2FA36B' },
};
// why: On a dark floor the same coral and amber look dull, so dark mode lifts their glow and edge.
const TONE_DARK = { alert: { c: '#F04646', ei: 0.5, edge: '#FFB0B0' }, warn: { ei: 0.25 }, ok: { ei: 0.12 } };

// why: One rounded, bevelled block for every box-shaped model: soft corners are the site's look and one builder keeps them identical.
function roundedSlab(w, d, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  return g;
}
// why: The glow texture is made once and shared; each part would otherwise upload its own 128 px canvas to the GPU.
let glowTex = null;
// why: Builds the soft round gradient used under a part that is busy or failing.
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)'); grad.addColorStop(0.35, 'rgba(255,255,255,0.35)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c); return glowTex;
}

// shared geometry, built once
// why: Geometry is built once per shape and shared by every part of that kind, so twelve servers cost one set of vertices, not twelve.
const GEO = {};
// why: Returns the shared geometry for `key`, making it the first time it is asked for.
function geo(key, make) { return GEO[key] || (GEO[key] = make()); }

// Quality (owner: "Our website loads slow on other people's phone who have a bit slow processor"; and on 2026-11-29 "the 3d scroll is not smooth"). Four levels:
//   0 full: soft shadows on a 2048 map, antialiasing, up to 2x pixels
//   1 light: hard shadows on a 1024 map, up to 1.5x pixels, no frosted-glass blur on the page
//   2 lighter: no shadows, up to 1.25x pixels (a steady 60 fps with no shadows looks smoother than 30 with them)
//   3 lowest: no shadows, 1x pixels and the 3D draws at 30 fps: the last resort
// Sharpness is traded last (owner: "The animations are just too blur"): every level keeps antialiasing, and the first levels give up shadows, then pixels, then frame rate.
// A phone with few cores or little memory (or Data Saver on) starts light. A device that cannot hold about 45 fps steps down by itself, and steps back up when
// frames have been fast for a while, so one slow moment (a page still loading, a busy tab) does not leave it low. What it settled at is remembered for the next
// page, but only for 12 hours (the value carries its time; an older bare value from before is ignored).
// why: Same key as tech.katta.cc, so a device that was found slow there starts light here.
const Q_KEY = 'tk-r3d-q';
// why: Reads the remembered level; a stale or malformed value is deleted so it cannot keep misleading later visits.
const readQuality = () => {
  try { const v = localStorage.getItem(Q_KEY), q = parseQuality(v); if (q === null && v !== null) localStorage.removeItem(Q_KEY); return q; } catch { return null; } // storage blocked
};
// why: Remembers the level with its time, so the 12-hour expiry in quality.js can work.
const saveQuality = (q) => { try { localStorage.setItem(Q_KEY, `${q}@${Date.now()}`); } catch { /* storage blocked */ } };
let quality = readQuality() ?? startQuality(navigator);
// why: Every live world, so one level change (the watchdog fires in one) re-applies to all of them.
const worlds = new Set();
// why: Lets the page's CSS drop its own blur effects at the lower levels, which frees the GPU for the scene.
const markLite = () => document.documentElement.classList.toggle('lite', quality >= 1);
markLite();
// why: When the level last changed, so the watchdog does not step up within 15 s of a step down.
let lastChange = 0;
// why: The one place the level changes, so remembering it, the CSS class and every world's re-apply always happen together.
function setQuality(q) { quality = q; lastChange = performance.now(); markLite(); if (!pinned) saveQuality(q); worlds.forEach((f) => f()); }
// why: Settings (F6) can pin one of the four levels; a pinned level is the reader's choice, so the watchdog stops changing it and nothing pinned is remembered as "the device's level".
let pinned = false;
// why: Reads the reader's 3D quality setting and applies it: a pinned level is set now, "auto" just hands the level back to the watchdog (it keeps the level it has until it judges otherwise).
function applyQualityPref() {
  let level = null;
  try { level = qualityLevel(readSettings(localStorage).quality); } catch { /* storage blocked: automatic */ }
  pinned = level !== null;
  if (pinned && level !== quality) { quality = level; lastChange = performance.now(); markLite(); worlds.forEach((f) => f()); }
}
applyQualityPref();
// why: The settings panel and other tabs change the setting while a scene is running; the same event keeps every scene in step.
window.addEventListener(SETTINGS_EVENT, applyQualityPref);
window.addEventListener('storage', (e) => { if (e.key === null || e.key === SETTINGS_KEY) applyQualityPref(); });
// why: Steps one level lighter; level 3 is the floor.
const stepDown = () => { if (quality < 3) setQuality(quality + 1); };
// why: Steps one level heavier; level 0 is the ceiling.
const stepUp = () => { if (quality > 0) setQuality(quality - 1); };

// why: Makes one scene on `canvas` with its HTML labels in `overlay`. Returns null when WebGL is missing so the caller shows the 2D drawing.
// F2 additions (the problem canvas, FRONTEND.md 5): `arrows` puts an arrowhead on each path, `manual` makes a world that never draws by itself (tick() draws one frame), used to render the
// sidebar thumbnails once, from the same models, with no second animation loop.
// why: a part's name is typed by the person (or comes in a shared design) and the pill is built with innerHTML, so it is escaped or a name like <img onerror=…> would run
const escHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function createWorld(canvas, overlay, { reduced = false, still = false, label = '', arrows = false, manual = false, maxDpr = Infinity } = {}) {
  if (label) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', label); }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  if (!renderer.getContext()) return null;
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps the pastels' hue and saturation (ACES washes light colours out)
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = quality < 2;
  renderer.shadowMap.type = quality === 0 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, 0.5, 400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd8d0f5, 1.5);
  const sun = new THREE.DirectionalLight(0xffffff, 1.25);
  sun.castShadow = quality < 2; sun.shadow.mapSize.set(quality === 0 ? 2048 : 1024, quality === 0 ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  scene.add(hemi, sun, sun.target);
  scene.fog = new THREE.Fog(0xf8f7fb, 20, 60);
  { const pm = new THREE.PMREMGenerator(renderer); const room = new RoomEnvironment(); scene.environment = pm.fromScene(room, 0.04).texture; scene.environmentIntensity = 0.35; room.dispose(); pm.dispose(); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.11 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const grid = new THREE.GridHelper(160, 160, 0x1c1825, 0x1c1825);
  grid.material.transparent = true; grid.material.opacity = 0.06; grid.material.depthWrite = false; grid.position.y = 0.002; scene.add(grid);

  let pal = PALETTE.light, dark = false;
  const parts = new Map(), paths = new Map();
  let labels = {}, speed = 0.6, explodeIds = new Set(), avoidLeft = 0, pickCb = null, hoverId = null;

  // ---- parts ----
  // why: Builds one part's model from its kind, with its own materials (so state colours can differ per part) and the shared geometry.
  function buildPart(id, def) {
    const g = new THREE.Group(); g.position.set(def.x, -1.4, def.z);
    const mBlock = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, transparent: true, opacity: 0 });
    const mEdge = new THREE.LineBasicMaterial({ transparent: true, opacity: 0 });
    const mWhite = new THREE.MeshBasicMaterial({ color: def.kind === 'kafka' ? 0x1B1A22 : pal.led, transparent: true, opacity: 0, toneMapped: false });
    { const kc = kindColours(def.kind, dark); mBlock.color.set(kc[0]); mEdge.color.set(kc[1]); }
    const layers = [], hits = [], layersBack = [];
    let backMat = null, backLen = 0;
    // why: Adds a mesh plus its outline and records it as pickable, so a tap on any piece selects the whole part.
    const add = (geom, edgeGeom, y, parent = g, mat = mBlock) => {
      const mesh = new THREE.Mesh(geom, mat); mesh.position.y = y; mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); hits.push(mesh);
      if (edgeGeom) { const e = new THREE.LineSegments(edgeGeom, mEdge); e.position.y = y; parent.add(e); }
      return mesh;
    };
    // why: Cached rounded block and its edge lines for a size.
    const slab = (w, d, h, r) => { const k = `slab${w},${d},${h},${r}`; return [geo(k, () => roundedSlab(w, d, h, r)), geo(k + 'e', () => new THREE.EdgesGeometry(GEO[k], 30))]; };
    let top = 0;
    const k = def.kind;
    if (k === 'server') {
      const [sg, se] = slab(1.4, 1.4, 1.05, 0.12); add(sg, se, 0);
      const led = geo('led', () => new THREE.BoxGeometry(0.02, 0.07, 0.5));
      for (let j = 0; j < 2; j++) { const m = new THREE.Mesh(led, mWhite); m.position.set(0.735, 0.3 + j * 0.38, 0); g.add(m); }
      top = 1.1;
    } else if (k === 'cache') {
      const [sg, se] = slab(1.3, 1.3, 0.7, 0.14); add(sg, se, 0);
      const bolt = geo('bolt', () => { const b = new THREE.Shape(); b.moveTo(0.06, 0.3); b.lineTo(-0.14, -0.02); b.lineTo(0, -0.02); b.lineTo(-0.08, -0.3); b.lineTo(0.16, 0.04); b.lineTo(0.02, 0.04); b.closePath(); return new THREE.ShapeGeometry(b); });
      const m = new THREE.Mesh(bolt, mWhite); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 4; m.position.y = 0.78; g.add(m);
      top = 0.78;
    } else if (k === 'db') {
      const n = def.layers || 3;
      const cg = geo('disc', () => new THREE.CylinderGeometry(0.78, 0.78, 0.34, 48, 1)), ce = geo('disce', () => new THREE.EdgesGeometry(GEO.disc, 30));
      for (let i = 0; i < n; i++) { const lg = new THREE.Group(); g.add(lg); layers.push(lg); add(cg, ce, i * 0.42 + 0.17, lg); }
      top = n * 0.42;
    } else if (k === 'globe') {
      const s = new THREE.Mesh(geo('sphere', () => new THREE.SphereGeometry(0.6, 32, 16)), mBlock); s.position.y = 0.95; s.castShadow = true; g.add(s); hits.push(s);
      const w = new THREE.LineSegments(geo('wire', () => new THREE.WireframeGeometry(new THREE.SphereGeometry(0.61, 10, 6))), mEdge); w.position.y = 0.95; g.add(w);
      add(geo('gbase', () => new THREE.CylinderGeometry(0.42, 0.5, 0.12, 32)), geo('gbasee', () => new THREE.EdgesGeometry(GEO.gbase, 30)), 0.06);
      top = 1.55;
    } else if (k === 'laptop') {
      const [bg, be] = slab(1.6, 1.1, 0.06, 0.08); add(bg, be, 0);
      const scr = new THREE.Group(); scr.position.set(0, 0.08, -0.55); scr.rotation.x = -0.22; g.add(scr);
      const [sg, se] = slab(1.6, 0.05, 1.0, 0.03); add(sg, se, 0, scr);
      top = 1.05;
    } else if (k === 'lb') {
      add(geo('hex', () => new THREE.CylinderGeometry(0.85, 0.85, 0.24, 6)), geo('hexe', () => new THREE.EdgesGeometry(GEO.hex, 30)), 0.12);
      top = 0.3;
    } else if (k === 'kafka') {
      // a Kafka topic: N partition logs side by side, segment ticks across each, and a backlog bar inside that
      // grows from the consumer end when consumers fall behind (state.fill)
      const n = def.partitions || 3, L = 3.4;
      const [pg, pe] = slab(L, 0.56, 0.34, 0.1);
      const tick = geo('tick', () => new THREE.BoxGeometry(0.03, 0.012, 0.5));
      const back = geo('backlog', () => new THREE.BoxGeometry(1, 0.1, 0.4));
      const zs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 0.72);
      const mBack = new THREE.MeshStandardMaterial({ color: 0xF97316, roughness: 0.5, emissive: 0xF97316, emissiveIntensity: 0.25, transparent: true, opacity: 0 });
      for (const z of zs) {
        const m = add(pg, pe, 0); m.position.z = z; g.children[g.children.length - 1].position.z = z;
        for (let t = 1; t < 8; t++) { const tk = new THREE.Mesh(tick, mWhite); tk.position.set(-L / 2 + t * (L / 8), 0.36, z); g.add(tk); }
        const b = new THREE.Mesh(back, mBack); b.position.set(L / 2 - 0.05, 0.4, z); b.scale.x = 0.001; g.add(b); layersBack.push(b);
      }
      backMat = mBack; backLen = L - 0.1;
      top = 0.55;
    } else if (k === 'consumer') {
      // a consumer: an octagonal worker with a status band
      add(geo('oct', () => new THREE.CylinderGeometry(0.62, 0.62, 0.72, 8)), geo('octe', () => new THREE.EdgesGeometry(GEO.oct, 30)), 0.36);
      const band = new THREE.Mesh(geo('band', () => new THREE.CylinderGeometry(0.635, 0.635, 0.06, 8)), mWhite); band.position.y = 0.5; g.add(band);
      top = 0.8;
    } else if (k === 'queue') {
      const [qg, qe] = slab(0.5, 1.4, 0.5, 0.1);
      for (let i = 0; i < 4; i++) { const m = add(qg, qe, 0); m.position.x = -0.9 + i * 0.6; g.children[g.children.length - 1].position.x = -0.9 + i * 0.6; }
      top = 0.6;
    } else {
      const [sg, se] = slab(0.9, 0.9, 0.5, 0.1); add(sg, se, 0);
      top = 0.55;
    }
    const glow = new THREE.Mesh(geo('plane', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xf07b3f, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    glow.rotation.x = -Math.PI / 2; glow.scale.set(5, 5, 1); glow.position.y = 0.015; g.add(glow);
    const ring = new THREE.Mesh(geo('ring', () => new THREE.RingGeometry(1.15, 1.2, 64)), new THREE.MeshBasicMaterial({ color: 0xf07b3f, transparent: true, opacity: 0, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; g.add(ring);
    // why: The selection ring (F2): a thicker accent ring than the alert pulse, so a selected part reads at once and never fights a failing part's coral ring.
    const sel = new THREE.Mesh(geo('selring', () => new THREE.RingGeometry(1.02, 1.2, 64)), new THREE.MeshBasicMaterial({ color: 0x2F4BB3, transparent: true, opacity: 0, depthWrite: false }));
    sel.rotation.x = -Math.PI / 2; sel.position.y = 0.012; sel.scale.setScalar(k === 'kafka' ? 1.9 : k === 'queue' ? 1.3 : 1); g.add(sel);
    scene.add(g);
    const pill = document.createElement('div'); pill.className = 'p3'; pill.style.opacity = '0'; overlay.appendChild(pill);
    hits.forEach((h) => { h.userData.part = id; });
    return { id, def, g, mBlock, mEdge, mWhite, layers, hits, top, glow, ring, sel, pill, layersBack, backMat, backLen, fill: 0, state: '', vis: 0, rise: -1.4, explode: 0, gone: false };
  }
  // why: Frees a part's GPU materials and its label when it sinks away, so a long visit does not leak memory.
  function disposePart(p) {
    scene.remove(p.g); p.backMat?.dispose(); p.mBlock.dispose(); p.mEdge.dispose(); p.mWhite.dispose(); p.glow.material.dispose(); p.ring.material.dispose(); p.sel.material.dispose(); p.pill.remove();
  }

  // ---- paths: L-shaped dashed lines on the floor, requests moving along them (instanced dots from one pool) ----
  // why: Every request dot of every path is one slot in a single instanced mesh: 900 dots is one draw call, and a cap keeps a huge design from growing it.
  const MAX_DOTS = 900;
  // why: The pooled request dots (see MAX_DOTS).
  const dots = new THREE.InstancedMesh(geo('dot', () => new THREE.BoxGeometry(0.1, 0.1, 0.1)), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), MAX_DOTS);
  dots.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const hiddenM = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < MAX_DOTS; i++) { dots.setMatrixAt(i, hiddenM); dots.setColorAt(i, new THREE.Color(1, 1, 1)); }
  scene.add(dots);
  const freeDots = Array.from({ length: MAX_DOTS }, (_, i) => MAX_DOTS - 1 - i);
  // why: The problem canvas's arrows (`arrows`), sized after a friend said they were hard to see (2026-12-19): a ribbon about a tenth of a part's width and a head
  // about a quarter of it, big enough to read at the default zoom and still well inside the parts. HEAD_BACK puts the head's tip on a part's footprint edge (FOOT_HALF).
  const RIBBON_W = 0.12, HEAD_R = 0.24, HEAD_LEN = 0.55, HEAD_BACK = 0.85 + HEAD_LEN / 2, HEAD_Y = HEAD_R;
  // why: Shared by every arrowhead (one geometry, many meshes); the old 0.11-wide cone was too small to see.
  const bigCone = () => new THREE.ConeGeometry(HEAD_R, HEAD_LEN, 16);
  // why: Points a cone along `dir` with its tip on the receiving part's edge, resting on the floor (centre at its radius) so it does not float or sink.
  function placeHead(m, B, dir, y) { m.position.set(B.x - dir.x * HEAD_BACK, y, B.z - dir.z * HEAD_BACK); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); }
  // why: A flat band of width w along an L of floor points: one quad per leg, each stretched by half the width at both ends so the corner is filled, not notched.
  // A leg of zero length (two parts in a row) is skipped. Plain triangles, so it is one draw call and needs no line-width support from the GPU.
  function ribbonGeo(pts, w) {
    const pos = [], h = w / 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d < 1e-6) continue;
      const ux = dx / d, uz = dz / d, nx = -uz * h, nz = ux * h;
      const x0 = a.x - ux * h, z0 = a.z - uz * h, x1 = b.x + ux * h, z1 = b.z + uz * h, y = a.y;
      pos.push(x0 + nx, y, z0 + nz, x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz, x0 + nx, y, z0 + nz, x1 - nx, y, z1 - nz, x0 - nx, y, z0 - nz);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }
  // why: Draws an L-shaped dashed line on the floor between two parts, with a few dots that will travel along it.
  function buildPath(id, a, b) {
    const A = parts.get(a).def, B = parts.get(b).def;
    const pts = [new THREE.Vector3(A.x, 0.03, A.z), new THREE.Vector3(B.x, 0.03, A.z), new THREE.Vector3(B.x, 0.03, B.z)];
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineDashedMaterial({ color: pal.path, dashSize: 0.07, gapSize: 0.22, transparent: true, opacity: 0 });
    const line = new THREE.Line(g, mat); line.computeLineDistances(); scene.add(line);
    // why: On the problem canvas (`arrows`) a 1 px dashed line was hard to see (a friend's feedback, 2026-12-19), and WebGL draws every line 1 px wide. So there the path
    // is a flat solid ribbon of real width on the floor, in the path's colour, and the thin line is hidden. The landing and stories keep their dashed line.
    let ribbon = null;
    if (arrows) {
      line.visible = false;
      ribbon = new THREE.Mesh(ribbonGeo(pts, RIBBON_W), new THREE.MeshBasicMaterial({ color: pal.path, transparent: true, opacity: 0, depthWrite: false }));
      scene.add(ribbon);
    }
    const curve = new THREE.CurvePath(); curve.add(new THREE.LineCurve3(pts[0], pts[1])); curve.add(new THREE.LineCurve3(pts[1], pts[2]));
    const len = Math.max(0.5, curve.getLength()), n = Math.min(8, Math.max(2, Math.round(len / 1.6)));
    const ds = [];
    for (let k = 0; k < n && freeDots.length; k++) ds.push({ t: k / n, i: freeDots.pop() });
    // why: An arrowhead at the receiving end (F2): a path on the problem canvas is a call with a direction, and the run result says which call failed.
    let arrow = null;
    if (arrows) {
      const dz = B.z - A.z, dx = B.x - A.x, dir = Math.abs(dz) > 1e-6 ? new THREE.Vector3(0, 0, Math.sign(dz)) : new THREE.Vector3(Math.sign(dx) || 1, 0, 0);
      arrow = new THREE.Mesh(geo('cone-lg', bigCone), new THREE.MeshBasicMaterial({ color: pal.path, transparent: true, opacity: 0, depthWrite: false }));
      placeHead(arrow, B, dir, HEAD_Y); scene.add(arrow);
    }
    return { id, a, b, line, mat, curve, len, arrow, ribbon, sig: `${a}|${b}|${A.x}|${A.z}|${B.x}|${B.z}`, dots: ds, state: '', op: 0, gone: false };
  }
  // why: Gives the path's dots back to the pool and frees its line.
  function disposePath(p) {
    scene.remove(p.line); p.line.geometry.dispose(); p.mat.dispose();
    if (p.arrow) { scene.remove(p.arrow); p.arrow.material.dispose(); }
    if (p.ribbon) { scene.remove(p.ribbon); p.ribbon.geometry.dispose(); p.ribbon.material.dispose(); }
    for (const d of p.dots) { dots.setMatrixAt(d.i, hiddenM); freeDots.push(d.i); }
  }

  // ---- F3: the temporary overlay (FRONTEND.md 5.5): arrows that are not part of the system ----
  // why: A Wiring Error says an arrow is missing, so the picture must show it where it should go. It lives apart from `paths` so it never takes dots, a state or a selection, and
  // setOverlay({ missing: [] }) removes it without touching the design's own arrows.
  let overlayObjs = [];
  // why: Frees the overlay's lines and arrowheads (the cone geometry is shared and stays).
  function clearOverlay() {
    for (const o of overlayObjs) { scene.remove(o); if (o.isLine || o.userData.ownGeo) o.geometry.dispose(); o.material.dispose(); }
    overlayObjs = [];
  }
  // why: Draws each missing arrow as a dashed coral L (the same route a real arrow takes) with a coral head, a little above the real paths so it is never hidden by one. A pair whose part is gone is skipped.
  function setOverlay({ missing = [] } = {}) {
    clearOverlay();
    const coral = new THREE.Color(TONE.alert.dot);
    for (const [a, b] of missing) {
      const PA = parts.get(a), PB = parts.get(b);
      if (!PA || !PB || PA.gone || PB.gone) continue;
      const A = { x: PA.target[0], z: PA.target[1] }, B = { x: PB.target[0], z: PB.target[1] };
      const pts = [new THREE.Vector3(A.x, 0.05, A.z), new THREE.Vector3(B.x, 0.05, A.z), new THREE.Vector3(B.x, 0.05, B.z)];
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: coral, dashSize: 0.22, gapSize: 0.14, transparent: true, opacity: 0.95 }));
      line.computeLineDistances(); scene.add(line); overlayObjs.push(line);
      // why: the missing arrow gets the same wide ribbon as a real one (in coral, see-through so it still reads as 'not there yet'), or it would be the faintest thing on screen
      const band = new THREE.Mesh(ribbonGeo(pts, RIBBON_W), new THREE.MeshBasicMaterial({ color: coral, transparent: true, opacity: 0.45, depthWrite: false }));
      band.userData.ownGeo = true; scene.add(band); overlayObjs.push(band);
      const dz = B.z - A.z, dx = B.x - A.x, dir = Math.abs(dz) > 1e-6 ? new THREE.Vector3(0, 0, Math.sign(dz)) : new THREE.Vector3(Math.sign(dx) || 1, 0, 0);
      const head = new THREE.Mesh(geo('cone-lg', bigCone), new THREE.MeshBasicMaterial({ color: coral, transparent: true, opacity: 0.95, depthWrite: false }));
      placeHead(head, B, dir, HEAD_Y + 0.02); scene.add(head); overlayObjs.push(head);
    }
  }

  // why: Makes the scene match a system: new parts rise, removed parts sink, kept parts glide to their place; paths are rebuilt because they are cheap.
  function setSystem({ parts: P = {}, paths: L = {} }, { instant = false } = {}) {
    for (const [id, def] of Object.entries(P)) {
      const old = parts.get(id);
      if (old && !old.gone && old.def.kind === def.kind && (old.def.layers || 3) === (def.layers || 3) && (old.def.partitions || 3) === (def.partitions || 3)) {
        old.def = { ...old.def, ...def }; old.target = [def.x, def.z];
        continue;
      }
      if (old) { disposePart(old); parts.delete(id); }
      const p = buildPart(id, def); p.target = [def.x, def.z];
      if (instant || reduced) { p.vis = 1; p.rise = 0; }
      parts.set(id, p);
    }
    for (const [id, p] of parts) if (!(id in P)) p.gone = true;
    // paths are rebuilt when their ends move (cheap)
    // F2: a path whose two ends have not moved is kept, because a drag on the problem canvas calls this on every step and must not rebuild four hundred lines each time.
    for (const [id, [a, b]] of Object.entries(L)) {
      const A = parts.get(a), B = parts.get(b), old = paths.get(id);
      const ok = A && B && !A.gone && !B.gone;
      if (old && ok && old.sig === `${a}|${b}|${A.target[0]}|${A.target[1]}|${B.target[0]}|${B.target[1]}`) continue;
      if (old) { disposePath(old); paths.delete(id); }
      if (ok) paths.set(id, buildPath(id, a, b));
    }
    for (const [id, p] of paths) if (!(id in L)) { disposePath(p); paths.delete(id); }
    for (const p of parts.values()) if (!p.gone) p.g.position.x = p.target[0], p.g.position.z = p.target[1];
    if (instant || reduced) for (const p of paths.values()) p.op = 1;
  }

  // A state, optionally blended from another: mix 0 shows `from`, 1 shows this state, in between the colours, glows,
  // visibility and request paths blend. Scroll stories drive mix from the scroll position. reveal (id → 0..1) raises
  // parts out of the floor one by one; rate sets how tightly the picture follows (higher = closer to the scroll).
  let mix = 1, fromLabels = null, explodePrev = new Set(), fillNow = {}, fillPrev = {};
  // why: Sets how the system looks (status colours, labels, speed). `from` and `mix` blend two states so a scroll can drive the change both ways.
  function setState({ parts: S = {}, paths: L = {}, labels: B = {}, speed: sp, explode = [], fill = {}, avoid = 0 } = {}, { from = null, mix: m = 1, reveal = null, rate = 5 } = {}) {
    for (const [id, p] of parts) { p.state = S[id] || ''; p.prev = from ? (from.parts?.[id] || '') : p.state; p.reveal = reveal?.[id] ?? 1; }
    for (const [id, p] of paths) {
      const gone = (st, k) => st?.[k] === 'hidden';
      p.state = gone(S, p.a) || gone(S, p.b) ? 'hidden' : L[id] || L[p.b] || '';
      p.prev = from ? (gone(from.parts, p.a) || gone(from.parts, p.b) ? 'hidden' : from.paths?.[id] || from.paths?.[p.b] || '') : p.state;
      p.reveal = Math.min(reveal?.[p.a] ?? 1, reveal?.[p.b] ?? 1);
    }
    mix = Math.max(0, Math.min(1, m)); fromLabels = from ? (from.labels || {}) : null;
    labels = B; if (sp != null) speed = from && from.speed != null ? from.speed + (sp - from.speed) * mix : sp;
    fillNow = fill; fillPrev = from ? (from.fill || {}) : fill;
    explodeIds = new Set(explode); explodePrev = new Set(from ? from.explode || [] : explode); avoidLeft = avoid; stateRate = rate;
  }
  let stateRate = 5, camRate = 4.5;

  // ---- camera ----
  const camGoal = { t: [0, 0], dist: 40, az: 45, el: 30, sx: 0.5, sy: 0.5 };
  const cam = { ...camGoal, t: [0, 0] };
  // why: Sends the camera toward a goal; the loop eases it there, or it jumps when asked (or when the reader wants less motion).
  function setCamera(c, { instant = false, rate = 4.5 } = {}) {
    camRate = rate;
    Object.assign(camGoal, c, { t: [...(c.t || camGoal.t)] });
    if (instant || reduced) Object.assign(cam, camGoal, { t: [...camGoal.t] });
  }
  /** the camera target and distance that frame the current parts */
  // why: The camera target and distance that frame every part, so a caller needs no hand-tuned numbers for a new system.
  function frame(pad = 1) {
    const live = [...parts.values()].filter((p) => !p.gone);
    if (!live.length) return { t: [0, 0], dist: 30 };
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of live) { x0 = Math.min(x0, p.target[0]); x1 = Math.max(x1, p.target[0]); z0 = Math.min(z0, p.target[1]); z1 = Math.max(z1, p.target[1]); }
    const span = Math.max(x1 - x0, z1 - z0, 4);
    return { t: [(x0 + x1) / 2, (z0 + z1) / 2], dist: (span * 2.2 + 12) * pad };
  }

  let W = 1, H = 1;
  // why: every label distance below (gaps, margins, the top clearance) is written for the 16 px root; on a wide screen the root grows (scale.js), and labels that grew with it
  // but kept their old gaps would touch each other and sit under the taller header. Re-read on resize, which is the only moment the root size changes.
  let ui = 1;
  // why: Keeps the drawing buffer matched to the canvas, with a pixel ratio the quality level caps (2x pixels is the costliest part of a frame on a phone).
  // why: setSize reallocates the drawing buffer (and clears it) even for the same size, so a resize that changes nothing (a ResizeObserver echo, a quality step that keeps the pixel ratio) must not touch it: that was a visible hitch in the middle of a scroll.
  let sizedW = 0, sizedH = 0, sizedPr = 0;
  function resize() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    ui = uiScale();
    const pr = pixelRatioFor(window.devicePixelRatio, quality, W, maxDpr);
    camera.aspect = W / H;
    if (W === sizedW && H === sizedH && pr === sizedPr) return;
    sizedW = W; sizedH = H; sizedPr = pr;
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
  }
  addEventListener('resize', resize);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null; ro?.observe(canvas);
  resize();

  // why: Puts the camera on its orbit each frame: phones sit closer and the scene is shifted so the story's words have room.
  function placeCamera(now) {
    const phone = W <= 760;
    // phones: the scene fills the screen and comes close (parts may run off the edges), as the words sit over it
    const d = cam.dist * (phone ? Math.min(1.3, 1.45 / Math.max(camera.aspect, 0.6)) : Math.max(1, 1.45 / Math.max(camera.aspect, 0.6)));
    const drift = reduced || still ? 0 : Math.sin(now * 0.00015) * 1.2;
    const az = THREE.MathUtils.degToRad(cam.az + drift), el = THREE.MathUtils.degToRad(cam.el);
    const [tx, tz] = cam.t;
    camera.position.set(tx + d * Math.cos(el) * Math.sin(az), d * Math.sin(el), tz + d * Math.cos(el) * Math.cos(az));
    camera.lookAt(tx, 0.5, tz);
    const sx = phone && cam.phoneCentre !== false ? 0.5 : cam.sx, sy = phone ? (cam.phoneSy ?? 0.55) : cam.sy;
    camera.setViewOffset(W, H, (0.5 - sx) * W, (0.5 - sy) * H, W, H);
    camera.updateProjectionMatrix();
    scene.fog.near = d * 0.8; scene.fog.far = d * 2;
    sun.target.position.set(tx, 0, tz); sun.position.set(tx - 7, 16, tz + 9);
  }

  // ---- theme ----
  // why: Re-colours the floor and light when the page theme changes, without rebuilding the parts.
  function applyTheme() {
    dark = document.documentElement.dataset.theme === 'dark';
    pal = dark ? PALETTE.dark : PALETTE.light;
    scene.fog.color.set(pal.page); grid.material.color.set(pal.grid); grid.material.opacity = pal.gridOp;
    ground.material.opacity = pal.shadow; hemi.intensity = pal.hemi; sun.intensity = pal.sun; hemi.groundColor.set(pal.ground);
  }
  // why: Follows the theme switch while the page is open.
  const themeObs = new MutationObserver(applyTheme);
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  applyTheme();
  // why: The look for a status in the current theme, or null for no status.
  const tone = (st) => { const t = TONE[st]; if (!t) return null; return dark ? { ...t, ...TONE_DARK[st] } : t; };

  // ---- picking (the simulator: click a part) ----
  // why: Shared ray, pointer and floor plane objects, allocated once so picking does no per-event allocation.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  // why: Which part is under the pointer, by casting a ray at every visible model.
  function hit(ev) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const all = [...parts.values()].filter((p) => !p.gone).flatMap((p) => p.hits);
    return ray.intersectObjects(all, false)[0]?.object.userData.part || null;
  }
  /** the id of the part under a point of the screen (clientX, clientY), or null */
  // why: Public: the part at a screen point, so a page can pick without owning a ray caster.
  const pickAt = (x, y) => hit({ clientX: x, clientY: y });
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), onFloor = new THREE.Vector3();
  /** where the point of the screen meets the floor, as [x, z] in world units, or null */
  // why: Public: where a screen point meets the floor, for placing and dragging parts (the problem canvas, F2).
  function groundAt(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, onFloor) ? [onFloor.x, onFloor.z] : null;
  }
  // why: A click is a pick only when a page asked for picks (onPick), so decorative scenes ignore the pointer.
  const onClick = (ev) => { if (pickCb) pickCb(hit(ev)); };
  // why: Hover feedback (pointer cursor) only where picking is on.
  const onMove = (ev) => { if (!pickCb) return; const h = hit(ev); hoverId = h; canvas.style.cursor = h ? 'pointer' : ''; };
  canvas.addEventListener('click', onClick); canvas.addEventListener('pointermove', onMove);

  // why: Where a part sits on the canvas, as the screen box of its footprint standing as tall as the model, so the problem canvas can put connect handles on its sides and tell
  // whether a pointer is over it. The engine gives no outline, so the footprint is a nominal block (FOOT_HALF, close to the models' 0.7 to 0.8 half-widths) and a box that is
  // slightly generous is the safe side. Writes into `out` (no allocation per call) and returns false when the part is not there; called only when the view or a hovered part changes.
  const FOOT_HALF = 0.85;
  function boundsOf(id, out) {
    const p = parts.get(id);
    if (!p || p.gone) return false;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      tmpV.set(p.target[0] + ((i & 1) ? FOOT_HALF : -FOOT_HALF), (i & 2) ? p.top : 0, p.target[1] + ((i & 4) ? FOOT_HALF : -FOOT_HALF)).project(camera);
      // a corner behind the camera (or past its far plane) projects mirrored, which would make a huge false box that catches every arrow: such a part is not on screen
      if (tmpV.z < -1 || tmpV.z > 1) return false;
      const sx = (tmpV.x + 1) / 2 * W, sy = (1 - tmpV.y) / 2 * H;
      if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
    }
    out.x0 = x0; out.y0 = y0; out.x1 = x1; out.y1 = y1;
    return true;
  }
  // why: A number that changes whenever the picture moves (camera or canvas size), so an overlay that sits on screen positions knows to re-project them. It compares the live camera, not
  // the goal it eases toward, so an overlay follows an eased move frame by frame, and it allocates nothing.
  const stampNow = new Float64Array(9), stampSeen = new Float64Array(9); let stampN = 0;
  function viewStamp() {
    stampNow[0] = cam.t[0]; stampNow[1] = cam.t[1]; stampNow[2] = cam.dist; stampNow[3] = cam.az; stampNow[4] = cam.el; stampNow[5] = cam.sx; stampNow[6] = cam.sy; stampNow[7] = W; stampNow[8] = H;
    for (let i = 0; i < 9; i++) if (stampNow[i] !== stampSeen[i]) { stampSeen.set(stampNow); stampN += 1; break; }
    return stampN;
  }

  // ---- labels ----
  const tmpV = new THREE.Vector3(), mtx = new THREE.Matrix4(), col = new THREE.Color();
  // why: World point to canvas pixels, to anchor an HTML label to its part.
  function project(x, y, z) { tmpV.set(x, y, z).project(camera); return [(tmpV.x + 1) / 2 * W, (1 - tmpV.y) / 2 * H, tmpV.z]; }
  // Labels never overlap: each frame they are collected (place), then laid out together (layoutLabels). A label
  // tries its own spot just above its part first, then spots further up and to either side; if it had to move, a thin
  // leader line ties it back to its part. Positions ease toward their target so labels do not jump.
  const queue = [];
  // a label's size is measured once; when a web font arrives later the pills change width, so measure again (slow connections showed pills stacked over each other)
  let fontGen = 0; try { document.fonts?.addEventListener?.('loadingdone', () => { fontGen += 1; }); document.fonts?.ready?.then(() => { fontGen += 1; }); } catch { /* old browser */ }
  let labelMaxY = 0.52, labelMinY = 76, labelMinX = 8, labelMode = 'free'; // 'edge': callouts in two columns at the sides (small screens) // labels may not sit higher than labelMinY px (76 clears the landing's top bar)
  const leaders = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  leaders.setAttribute('class', 'p3-leaders'); overlay.appendChild(leaders);
  const lines = [];
  // why: Queues a label for layout, or hides it when its part is off screen, behind the camera or under the words.
  function place(el, x, y, z, show) {
    const [sx, sy, sz] = project(x, y, z);
    const on = show && sz < 1 && sx > (W > 760 ? W * avoidLeft : -200) && sx < W - 30 * ui && sy > Math.min(40 * ui, (labelMinY + 24) * ui) && sy < (W > 760 ? H - 20 * ui : H * labelMaxY);
    if (on) queue.push({ el, ax: sx, ay: sy }); else { el.style.opacity = '0'; el._placed = false; }
  }
  /** move a label toward its spot (eased so labels glide, not jump) and draw its leader line from (cx, cy) to the part */
  // why: Eases a label to its spot and draws its leader line when it had to move away from its part.
  function put(el, best, ax, ay, cx, cy, used) {
    const e = reduced || !el._placed ? 1 : 0.25;
    el._x = el._placed ? el._x + (best.x - el._x) * e : best.x;
    el._y = el._placed ? el._y + (best.y - el._y) * e : best.y;
    el._placed = true;
    el.style.opacity = ''; el.style.translate = '0 0';
    el.style.transform = `translate(${el._x.toFixed(1)}px, ${el._y.toFixed(1)}px)`;
    if (Math.hypot(cx - ax, cy - ay) <= 12 * ui) return used;
    let ln = lines[used];
    if (!ln) { ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); leaders.appendChild(ln); lines.push(ln); }
    ln.setAttribute('x1', ax.toFixed(1)); ln.setAttribute('y1', ay.toFixed(1)); ln.setAttribute('x2', cx.toFixed(1)); ln.setAttribute('y2', cy.toFixed(1));
    ln.style.display = '';
    return used + 1;
  }
  /** callouts: labels stand in two columns at the left and right edges, each column in its parts' top-to-bottom order,
   *  with a thin line to the part, so on a narrow screen they never pile onto the parts or each other */
  // why: Small screens: labels stand in two side columns instead of over the parts, where they would pile onto each other.
  function layoutEdge() {
    const size = (el) => { if (el._wh?.h0 !== el._h || el._wh.g !== fontGen) el._wh = { w: el.offsetWidth || 80, h: el.offsetHeight || 22, h0: el._h, g: fontGen }; return el._wh; };
    const byX = [...queue].sort((a, b) => a.ax - b.ax), half = Math.ceil(byX.length / 2);
    const cols = [[byX.slice(0, half), true], [byX.slice(half), false]];
    const gap = 8 * ui, top = labelMinY * ui, bottom = H * Math.min(labelMaxY, 1) - gap;
    let used = 0;
    for (const [col, left] of cols) {
      col.sort((a, b) => a.ay - b.ay);
      const ys = []; let y = top;
      for (const q of col) { const { h } = size(q.el); const want = Math.max(q.ay - h / 2, y); ys.push(want); y = want + h + gap; }
      const over = y - gap - bottom; // too tall: lift the column, but not above the top
      if (over > 0) for (let k = 0; k < ys.length; k++) ys[k] = Math.max(top + k * 0, ys[k] - over);
      for (let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k], ys[k - 1] + size(col[k - 1].el).h + gap);
      col.forEach((q, k) => {
        const { w, h } = size(q.el), x = left ? gap : W - w - gap, best = { x, y: ys[k] };
        used = put(q.el, best, q.ax, q.ay, left ? x + w : x, ys[k] + h / 2, used);
      });
    }
    for (let i = used; i < lines.length; i++) lines[i].style.display = 'none';
    queue.length = 0;
  }
  // why: Lays labels out so none overlap: each tries its own spot above its part, then spots further up and aside.
  function layoutLabels() {
    if (labelMode === 'edge') return layoutEdge();
    const boxes = [];
    const sx6 = 6 * ui, sy4 = 4 * ui, top = labelMinY * ui, left = labelMinX * ui;
    const hit = (b) => boxes.some((o) => b.x < o.x + o.w + sx6 && b.x + b.w + sx6 > o.x && b.y < o.y + o.h + sy4 && b.y + b.h + sy4 > o.y);
    queue.sort((a, b) => a.ay - b.ay);
    let used = 0;
    for (const q of queue) {
      const { el, ax, ay } = q;
      if (el._wh?.h0 !== el._h || el._wh.g !== fontGen) el._wh = { w: el.offsetWidth || 80, h: el.offsetHeight || 22, h0: el._h, g: fontGen };
      const w = el._wh.w, h = el._wh.h;
      const home = { x: ax - w / 2, y: ay - h - sx6, w, h };
      let best = null;
      for (let k = 0; k < 7 && !best; k++) {
        for (const dx of k === 0 ? [0] : [0, -(w / 2 + 14 * ui), w / 2 + 14 * ui]) {
          const b = { x: Math.max(left, Math.min(W - w - 8 * ui, home.x + dx)), y: Math.max(top, home.y - k * (h + sx6)), w, h };
          if (!hit(b)) { best = b; break; }
        }
      }
      best = best || { ...home, x: Math.max(left, home.x) };
      boxes.push(best);
      // leader line when the label sits away from its part
      const cx = Math.max(best.x + sx6, Math.min(best.x + w - sx6, ax)), cy = best.y + h;
      used = put(el, best, ax, ay, cx, cy, used);
    }
    for (let i = used; i < lines.length; i++) lines[i].style.display = 'none';
    queue.length = 0;
  }

  // ---- how a state looks (targets the loop blends between) ----
  const colA = new THREE.Color(), colB = new THREE.Color();
  // why: A kind's [fill, edge] in the current theme.
  const kindCol = (kind) => kindColours(kind, dark);
  // why: Colours change in the middle of a blend (smoothstep), so the muddy in-between of two hues stays short.
  const cmix = (m) => { const x = Math.max(0, Math.min(1, (m - 0.3) / 0.35)); return x * x * (3 - 2 * x); };
  // why: The target look of one part in one state; the loop blends between two of these.
  function look(state, p, now) {
    const t = tone(state), k = kindCol(p.def.kind);
    return {
      hidden: state === 'hidden' ? 1 : 0, vis: state === 'dim' ? 0.22 : 1,
      c: t?.c || k[0], e: t ? t.e : pal.blockE, ei: t ? t.ei : pal.blockEI, edge: t?.edge || k[1],
      glow: t ? t.glow : '#F07B3F', glowOp: state === 'alert' ? 0.42 + 0.1 * Math.sin(now * 0.004) : state === 'warn' ? 0.34 : t ? 0.22 : 0,
    };
  }
  // why: The idle arrow's opacity on the problem canvas: strong enough to read in both themes, a little short of solid so a selected arrow (0.95, accent) still stands out.
  const ARROW_OP = 0.85;
  // why: The target look of one path in one state.
  function pathLook(st) {
    const t = tone(st);
    // why: on the problem canvas (`arrows`) an idle arrow is the design itself, not background, so it is drawn nearly opaque (ARROW_OP) instead of the landing's faint pathOp
    return { op: st === 'hidden' ? 0 : st === 'down' ? 0.12 : st === 'dim' ? 0.08 : st === 'ok' ? (arrows ? 0.95 : 0.75) : st === 'alert' || st === 'warn' ? (arrows ? 0.9 : 0.7) : arrows ? ARROW_OP : pal.pathOp,
      col: t ? t.dot : pal.path, dot: t ? t.dot : pal.dot, solid: st === 'ok', show: st !== 'hidden' && st !== 'down' && st !== 'dim' };
  }

  // ---- the loop ----
  // why: Linear blend, the one easing primitive of the loop.
  const lerp = (a, b, k) => a + (b - a) * k;
  let last = performance.now(), running = true, raf = 0, dead = false;
  // why: Callbacks that want to run once per drawn frame, after the draw; a Set so removing one during a frame is safe.
  const frameCbs = new Set();
  // why: A manual world schedules no frames of its own; every other world keeps drawing.
  const next = () => (manual ? 0 : requestAnimationFrame(loop));
  // the watchdog: it times about 2 s of frames at a time. Slower than 22 ms a frame on average (about 45 fps) twice in a row steps down a level; faster than 17.5 ms
  // (about 57 fps) for three readings in a row (6 s), and not within 15 s of a change, steps back up. The first 4 s after the world is made and the first 2 s after the tab
  // comes back are not counted: the page is still loading, or the browser is waking up, and that says nothing about the device. Timed, not counted, so the slowest phones
  // are caught as fast as the rest.
  let wFrames = 0, wSum = 0, lastDraw = 0; const watch = newWatch(); const born = performance.now(); let wokeAt = born;
  // why: Applies the current level to this world: shadows, map size and pixel ratio. It rebuilds shadow state because three.js caches it.
  const applyQuality = () => {
    // why: only a change of the shadow kind changes the shaders, and recompiling every material is the long task a quality step used to cost mid-scroll (about 200 ms); a step that only changes the pixel ratio or the map size needs none of it.
    const type = quality === 0 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap, on = quality < 2;
    const shaders = renderer.shadowMap.type !== type || renderer.shadowMap.enabled !== on;
    renderer.shadowMap.type = type;
    renderer.shadowMap.enabled = sun.castShadow = on;
    const size = quality === 0 ? 2048 : 1024;
    if (shaders || sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    if (shaders) scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); });
    resize(); wFrames = 0; wSum = 0;
  };
  worlds.add(applyQuality);
  // why: One frame: the watchdog reading, camera and state easing, per-part and per-path updates, label layout, then draw.
  function loop(now) {
    if (!running) return;
    if (quality >= 3 && now - lastDraw < 31) { raf = next(); return; }
    const gap = now - last;
    if (!pinned && gap < 1000 && !document.hidden && now - born > 4000 && now - wokeAt > 2000) {
      if (++wFrames > 8) {
        wSum += gap;
        if (wSum > 2000) {
          const verdict = judge(watch, wSum / (wFrames - 8), quality, now - lastChange);
          if (verdict === 'down') stepDown(); else if (verdict === 'up') stepUp();
          wFrames = 0; wSum = 0;
        }
      }
    }
    lastDraw = now;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const k = reduced ? 1 : 1 - Math.exp(-dt * camRate);
    for (const key of ['dist', 'az', 'el', 'sx', 'sy']) cam[key] = lerp(cam[key], camGoal[key], k);
    cam.t = [lerp(cam.t[0], camGoal.t[0], k), lerp(cam.t[1], camGoal.t[1], k)];
    cam.phoneSy = camGoal.phoneSy; cam.phoneCentre = camGoal.phoneCentre;
    placeCamera(now);
    const s = reduced ? 1 : 1 - Math.exp(-dt * stateRate);

    for (const [id, p] of parts) {
      const A = look(p.prev ?? p.state, p, now), B = look(p.state, p, now);
      const hiddenF = lerp(A.hidden, B.hidden, mix), reveal = p.gone ? 0 : (p.reveal ?? 1) * (1 - hiddenF);
      p.vis = lerp(p.vis, reveal * lerp(A.vis, B.vis, mix), s);
      p.rise = lerp(p.rise, -1.4 * (1 - reveal), s);
      if (p.gone && p.vis < 0.02) { disposePart(p); parts.delete(id); continue; }
      p.g.position.y = p.rise; p.g.visible = p.vis > 0.02;
      const hover = id === hoverId;
      // colours change in the middle of the blend, so the in-between (a muddy mix of two hues) stays short
      const cm = cmix(mix);
      p.mBlock.color.lerp(colA.set(A.c).lerp(colB.set(B.c), cm), s);
      p.mBlock.emissive.lerp(colA.set(A.e).lerp(colB.set(B.e), cm), s);
      p.mBlock.emissiveIntensity = lerp(p.mBlock.emissiveIntensity, lerp(A.ei, B.ei, cm) + (hover ? 0.25 : 0), s);
      p.mBlock.opacity = p.vis; p.mBlock.transparent = p.vis < 0.99; p.mBlock.depthWrite = p.vis > 0.5;
      p.mEdge.color.lerp(colA.set(A.edge).lerp(colB.set(B.edge), cm), s);
      p.mEdge.opacity = 0.7 * p.vis; p.mWhite.opacity = p.vis;
      p.glow.material.color.copy(colA.set(A.glow).lerp(colB.set(B.glow), cm));
      p.glow.material.opacity = lerp(p.glow.material.opacity, lerp(A.glowOp, B.glowOp, mix) * p.vis, s);
      const alertNow = (mix >= 0.5 ? p.state : p.prev) === 'alert';
      if (alertNow && !reduced) { const ph = (now * 0.0006) % 1; p.ring.material.color.set(TONE.alert.glow); p.ring.scale.setScalar(0.8 + ph * 0.9); p.ring.material.opacity = 0.7 * (1 - ph) * Math.abs(mix - 0.5) * 2; }
      else { p.ring.material.opacity = lerp(p.ring.material.opacity, 0, s); p.ring.scale.setScalar(1); }
      p.sel.material.color.set(pal.dot); p.sel.material.opacity = lerp(p.sel.material.opacity, selParts.has(id) ? 0.9 * p.vis : 0, reduced ? 1 : Math.max(s, 0.3));
      if (p.layersBack.length) {
        p.fill = lerp(p.fill, lerp(fillPrev[id] || 0, fillNow[id] || 0, mix), s);
        p.backMat.opacity = p.fill > 0.01 ? p.vis : 0;
        for (const b of p.layersBack) { const w = Math.max(0.001, p.fill * p.backLen); b.scale.x = w; b.position.x = p.backLen / 2 - w / 2; }
      }
      if (p.layers.length) { p.explode = lerp(p.explode, lerp(explodePrev.has(id) ? 1 : 0, explodeIds.has(id) ? 1 : 0, mix), s); p.layers.forEach((lg, i) => { lg.position.y = i * 0.62 * p.explode; }); }
      // labels: the new state's once the blend is nearly done, the old one's near its start, none in between
      const useNew = mix >= 0.8, useOld = fromLabels && mix <= 0.2;
      const l = useNew || !fromLabels ? labels[id] : useOld ? fromLabels[id] : null;
      const st = useNew || !fromLabels ? p.state : p.prev;
      // why: l[3] marks a part whose code is still to write (#143, toLabels); the tag rides in the same pill so it moves and hides with the name
      if (l) { const html = `<i class="led ${l[1] || ''}" style="${l[1] ? '' : `background:var(--k-${p.def.kind})`}"></i><b title="${escHtml(l[2] ?? p.def.name)}">${escHtml(l[2] ?? p.def.name)}</b>${l[0] ? ` <span class="v ${l[1] || ''}">${l[0]}</span>` : ''}${l[3] ? ' <span class="code-left">Code left</span>' : ''}`; if (p.pill._h !== html) { p.pill.innerHTML = html; p.pill._h = html; } }
      place(p.pill, p.g.position.x, p.top + 0.45 + p.rise + (p.layers.length ? p.explode * 1.2 : 0), p.g.position.z, !!l && st !== 'hidden' && st !== 'dim' && p.vis > 0.6 && (p.reveal ?? 1) > 0.95);
    }

    for (const p of paths.values()) {
      p.op = lerp(p.op, 1, s);
      const pa = pathLook(p.prev ?? p.state), pb = pathLook(p.state);
      p.mat.opacity = lerp(p.mat.opacity, lerp(pa.op, pb.op, mix) * p.op * (p.reveal ?? 1), s);
      p.mat.color.lerp(colA.set(pa.col).lerp(colB.set(pb.col), cmix(mix)), s);
      const cur = mix >= 0.5 ? pb : pa;
      p.mat.dashSize = cur.solid ? 10 : 0.07;
      const show = cur.show && speed > 0 && p.op > 0.5 && (p.reveal ?? 1) > 0.9;
      for (const d of p.dots) {
        if (!reduced) d.t = (d.t + dt * speed / p.len) % 1;
        if (!show) { dots.setMatrixAt(d.i, hiddenM); continue; }
        p.curve.getPointAt(d.t, tmpV);
        mtx.makeTranslation(tmpV.x, 0.08, tmpV.z); dots.setMatrixAt(d.i, mtx);
        dots.setColorAt(d.i, col.set(cur.dot));
      }
    }
    dots.instanceMatrix.needsUpdate = true; if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
    // F2: arrowheads take their path's colour and fade; a selected path is drawn in the accent so the one that is open in the settings is clear.
    for (const p of paths.values()) {
      if (selPaths.has(p.id)) { p.mat.color.set(pal.dot); p.mat.opacity = 0.95; }
      if (p.arrow) { p.arrow.material.color.copy(p.mat.color); p.arrow.material.opacity = Math.min(1, p.mat.opacity + 0.15); }
      if (p.ribbon) { p.ribbon.material.color.copy(p.mat.color); p.ribbon.material.opacity = p.mat.opacity; }
    }
    // F2: group boxes follow the theme and the selection; each box's label is queued with the part labels so they never overlap.
    for (const [id, gm] of groups) {
      const on = selGroups.has(id);
      gm.fill.material.color.set(pal.dot); gm.fill.material.opacity = on ? 0.16 : 0.07;
      gm.edge.material.color.set(pal.dot); gm.edge.material.opacity = on ? 0.95 : 0.4;
      place(gm.pill, gm.x, 0.05, gm.z - gm.d / 2, true);
    }
    layoutLabels();
    renderer.render(scene, camera);
    // why: things that follow the scene (the tap ring) ride on this one loop instead of running a second requestAnimationFrame loop of their own.
    for (const cb of frameCbs) cb(now);
    raf = next();
  }
  // ---- F2: selection and groups (the problem canvas) ----
  // why: What is selected, by id, so the loop can draw the accent ring, line or box. A set per kind because ids of parts and groups share one space on the canvas but are drawn differently.
  let selParts = new Set(), selPaths = new Set(), selGroups = new Set();
  const setSelected = ({ parts: a = [], paths: b = [], groups: c = [] } = {}) => { selParts = new Set(a); selPaths = new Set(b); selGroups = new Set(c); };
  // why: Region, zone and network boxes (spec 5.4): a flat translucent rectangle on the floor with a dashed-looking outline and a label pill. Built once per group, moved and resized in place.
  const groups = new Map();
  const unitBox = () => geo('gbox', () => new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 0, -0.5), new THREE.Vector3(0.5, 0, 0.5), new THREE.Vector3(-0.5, 0, 0.5)]));
  function setGroups(G = {}) {
    for (const [id, gm] of groups) if (!(id in G)) { scene.remove(gm.fill, gm.edge); gm.fill.material.dispose(); gm.edge.material.dispose(); gm.pill.remove(); groups.delete(id); }
    for (const [id, d] of Object.entries(G)) {
      let gm = groups.get(id);
      if (!gm) {
        const fill = new THREE.Mesh(geo('plane', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ color: pal.dot, transparent: true, opacity: 0.07, depthWrite: false }));
        fill.rotation.x = -Math.PI / 2;
        const edge = new THREE.LineLoop(unitBox(), new THREE.LineBasicMaterial({ color: pal.dot, transparent: true, opacity: 0.4, depthWrite: false }));
        const pill = document.createElement('div'); pill.className = 'p3 p3-group'; overlay.appendChild(pill);
        scene.add(fill, edge);
        gm = { fill, edge, pill, x: 0, z: 0, d: 1, text: '' }; groups.set(id, gm);
      }
      // nested boxes sit a hair higher than their parents so the inner one is never hidden by the outer one
      const y = 0.012 + (d.depth || 0) * 0.006;
      gm.x = d.x; gm.z = d.z; gm.d = d.d;
      gm.fill.position.set(d.x, y, d.z); gm.fill.scale.set(d.w, d.d, 1);
      gm.edge.position.set(d.x, y + 0.002, d.z); gm.edge.scale.set(d.w, 1, d.d);
      // the label layout reads _h as 'what this pill shows' to know when to measure it again, so it is set to the text
      if (gm.text !== d.label) { gm.text = d.label; gm.pill.innerHTML = '<b></b>'; gm.pill.firstChild.textContent = d.label; gm.pill._h = d.label; }
    }
  }
  // why: One frame by hand, for a manual world (thumbnails): the caller reads the canvas right after, in the same task, while the drawing buffer is still valid.
  const tick = () => { last = performance.now() - 16; loop(performance.now()); };

  // draw only while it can be seen: a hidden tab, modal-covered page, or canvas scrolled off screen, costs no GPU time or battery
  let onScreen = true;
  // why: Draws only while the scene can be seen: a hidden tab, a covered page or a canvas scrolled off screen costs no GPU time or battery.
  const onVis = () => {
    if (dead) return;
    const modal = document.body.classList.contains('modal-open');
    if (!document.hidden && !modal) { wokeAt = performance.now(); wFrames = 0; wSum = 0; }
    const want = !document.hidden && onScreen && !modal;
    if (!want) running = false; else if (!running) { running = true; last = performance.now(); raf = next(); }
  };
  // why: A phone short of graphics memory takes the context away; stop drawing and let the page switch to the 2D drawing (world-lazy.js listens too).
  const onContextLost = (e) => {
    e.preventDefault?.();
    if (dead) return;
    running = false; cancelAnimationFrame(raf);
    canvas.closest('.stage')?.setAttribute('data-three', 'none');
  };
  // why: A manual world sits off screen on purpose, so the visibility rules that pause a normal world must not pause it.
  const seen = !manual && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; onVis(); }, { rootMargin: '120px' }) : null;
  const bodyObs = typeof MutationObserver !== 'undefined' ? new MutationObserver(onVis) : null;
  if (!manual) bodyObs?.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  seen?.observe(canvas);
  canvas.addEventListener('webglcontextlost', onContextLost);
  document.addEventListener('visibilitychange', onVis);
  raf = next();

  // why: Releases everything (listeners, observers, GPU objects, the WebGL context) so leaving a page or switching to 2D gives the memory back.
  function destroy() {
    worlds.delete(applyQuality); dead = true; running = false; cancelAnimationFrame(raf); seen?.disconnect(); bodyObs?.disconnect();
    removeEventListener('resize', resize); ro?.disconnect(); themeObs.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('click', onClick); canvas.removeEventListener('pointermove', onMove);
    for (const p of parts.values()) disposePart(p);
    for (const p of paths.values()) disposePath(p);
    clearOverlay();
    setGroups({});
    dots.material.dispose(); scene.environment?.dispose(); ground.geometry.dispose(); ground.material.dispose(); grid.geometry.dispose(); grid.material.dispose();
    renderer.dispose(); renderer.forceContextLoss(); overlay.replaceChildren();
  }
  return { setSystem, setState, setOverlay, setCamera, frame, setSelected, setGroups, tick, setLabelBand: (y) => { labelMaxY = y; }, setLabelTop: (px) => { labelMinY = px; }, setLabelMinX: (px) => { labelMinX = Math.max(8, px); }, setLabelMode: (m) => { labelMode = m; },
    /** a part's position on the canvas in px (for a card beside it), or null */
    pickAt, groundAt, getCamera: () => ({ ...camGoal, t: [...camGoal.t] }),
    boundsOf, viewStamp,
    screenOf: (id) => { const p = parts.get(id); if (!p || p.gone) return null; const [x, y] = project(p.g.position.x, p.top + p.rise, p.g.position.z); return [x, y]; }, onPick: (cb) => { pickCb = cb; },
    // why: Subscribes to every drawn frame and returns the unsubscribe; the engine's loop is the page's only per-frame loop.
    onFrame: (cb) => { frameCbs.add(cb); return () => frameCbs.delete(cb); }, destroy };
}
