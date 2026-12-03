// The 3D world: one renderer, one scene built from data (src/scenes), drawn as matte blocks with soft contact
// shadows, request dots on the paths, and HTML pills for labels and tags. It knows nothing about scrolling:
// src/three/story.ts tells it which state, camera and placement to show, every frame.
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  RingGeometry,
  Scene as ThreeScene,
  ShadowMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { boxAround, FOOTPRINT } from '../scenes/landing';
import type { Camera, Kind, Part, Scene, State } from '../scenes/types';
import { asidePlacement, blendState, cameraPosition, CENTRE, dimOpacity, fitDistance, lerpPlacement } from './blend';
import type { Blended, BlendedPart, Placement } from './blend';
import { buildKind, Resources, roundedBlock } from './kinds';
import type { Built } from './kinds';
import { readPalette } from './palette';
import type { Palette } from './palette';
import { createWatchdog, settingsFor, stepWatchdog, WINDOW_MS } from './quality';
import type { Level, Watchdog } from './quality';

export interface WorldOptions {
  /** The reader prefers reduced motion: the dots stand still and nothing pulses. */
  reduced: boolean;
  /** A name for the canvas (it is decoration; the page's still picture has the real description). */
  label: string;
  /** The quality level to start at. */
  level?: Level;
  /** Floor plates drawn under groups of parts, each with its name. */
  plates?: { name: string; ids: readonly string[] }[];
  /** Called when the watchdog moves to another quality level. */
  onLevel?: (level: Level) => void;
  /** Called when the browser takes the GPU context away. The world stops; the page should show the still picture. */
  onLost?: () => void;
}

export interface ScreenRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface World {
  /** Builds the parts and paths of a scene (parts not in it any more sink away). New parts start hidden. */
  setScene(scene: Scene, opts?: { instant?: boolean }): void;
  /** Shows `state`; with `from` and `mix` shows the blend of the two (mix 0 is `from`, 1 is `state`). */
  setState(state: State, opts?: { from?: State; mix?: number; stagger?: number }): void;
  setCamera(camera: Camera, phone?: boolean): void;
  /** Where the world stands on the stage, and how dim it is. */
  setPlacement(placement: Placement): void;
  /** 0 = centre and full strength, 1 = aside and dimmed. */
  setAside(amount: number, phone?: boolean): void;
  /** The coral ring under a part, or none. */
  setSelected(id: string | null): void;
  /** Called with the part under a click or tap, or null for empty floor. Returns a function that stops listening. */
  onPick(callback: (id: string | null) => void): () => void;
  /** Called at the start of every frame that is drawn, with the milliseconds since the one before. */
  onFrame(callback: (dt: number) => void): () => void;
  /** Where a part is on the screen (viewport pixels), or null while it is not showing. */
  partScreenRect(id: string): ScreenRect | null;
  /** The ids of the parts that are showing (standing, at least half). */
  visibleParts(): string[];
  /** Read the colour tokens again (after a theme switch). */
  refreshTheme(): void;
  /** Resolves after the first frame has been drawn. */
  firstFrame: Promise<void>;
  level(): Level;
  dispose(): void;
}

// Heights on the floor, in world units. Plates are 0.12 thick; everything else stands on them.
const PLATE = 0.12;
const SHADOW_Y = PLATE + 0.01;
const PATH_Y = PLATE + 0.02;
const HALO_Y = PLATE + 0.03;
const DOT_SPEED = 3;
const MAX_DOTS = 6;
const FOV = 26;
const LOOK_Y = 0.5;

interface PartObj {
  id: string;
  part: Part;
  built: Built;
  group: Group;
  hit: Mesh;
  shadow: Mesh;
  shadowMaterial: MeshBasicMaterial;
  halo: Mesh;
  haloMaterial: MeshBasicMaterial;
  /** The part's colours without any red mixed in, one per tint. */
  base: Color[];
  label: HTMLElement | null;
  tag: HTMLElement | null;
  lastFail: number;
  b: BlendedPart | null;
  /** Counts down while a part that left the scene sinks. */
  leaving: number;
}

interface PathObj {
  id: string;
  from: string;
  to: string;
  line: Mesh;
  material: MeshBasicMaterial;
  dotMaterial: MeshBasicMaterial;
  dots: Mesh[];
  marker: Mesh | null;
  markerMaterial: MeshBasicMaterial | null;
  markerKind: Kind | null;
  length: number;
}

interface PlateObj {
  ids: readonly string[];
  group: Group;
  outer: MeshBasicMaterial;
  inner: MeshBasicMaterial;
  caption: HTMLElement;
  /** Where the caption stands: the plate's front left corner. */
  x: number;
  z: number;
}

function gradientTexture(resources: Resources, stops: [number, string][]): CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return resources.track(new CanvasTexture(canvas));
}

export function createWorld(canvas: HTMLCanvasElement, overlay: HTMLElement, options: WorldOptions): World | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.type = PCFSoftShadowMap;
  canvas.setAttribute('aria-label', options.label);

  const resources = new Resources();
  const scene3 = new ThreeScene();
  const camera = new PerspectiveCamera(FOV, 1, 4, 900);
  let palette: Palette = readPalette();
  let level: Level = options.level ?? 0;
  let settings = settingsFor(level);

  // --- Lights: one key light, one soft sky light --------------------------------------------------------------
  const sky = new HemisphereLight(0xffffff, 0x9a98a8, 1.6);
  scene3.add(sky);
  const sun = new DirectionalLight(0xffffff, 1.9);
  sun.position.set(-12, 26, 20);
  sun.target.position.set(18, 0, 2);
  scene3.add(sun);
  scene3.add(sun.target);
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -24;
  sun.shadow.camera.right = 24;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 90;
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;

  // Real shadows (quality 0 only) fall on an invisible floor that only shows the shadows.
  const shadowFloor = new Mesh(
    resources.track(new PlaneGeometry(140, 70).rotateX(-Math.PI / 2)),
    resources.track(new ShadowMaterial({ opacity: 0.22 })),
  );
  shadowFloor.position.set(20, SHADOW_Y - 0.005, 2);
  shadowFloor.receiveShadow = true;
  scene3.add(shadowFloor);

  const flat = resources.geometry('flat', () => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const contactTexture = gradientTexture(resources, [
    [0, 'rgba(0,0,0,0.85)'],
    [0.55, 'rgba(0,0,0,0.35)'],
    [1, 'rgba(0,0,0,0)'],
  ]);
  const haloTexture = gradientTexture(resources, [
    [0, 'rgba(255,255,255,0.5)'],
    [0.55, 'rgba(255,255,255,0.55)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const hitMaterial = resources.track(new MeshBasicMaterial({ visible: false }));

  const parts = new Map<string, PartObj>();
  const paths = new Map<string, PathObj>();
  const plates: PlateObj[] = [];
  const tags = new Map<string, HTMLElement>();
  let sceneData: Scene | null = null;

  // The coral ring under the part that was tapped.
  const ring = new Mesh(
    resources.track(new RingGeometry(0.88, 1, 56).rotateX(-Math.PI / 2)),
    resources.track(new MeshBasicMaterial({ color: palette.beacon, transparent: true, depthWrite: false })),
  );
  ring.position.y = HALO_Y + 0.01;
  ring.visible = false;
  scene3.add(ring);
  let selected: string | null = null;

  // --- State ---------------------------------------------------------------------------------------------------
  let blended: Blended | null = null;
  let cameraData: Camera = { target: [0, 0], distance: 20, azimuth: -28, elevation: 34 };
  let phoneCamera = false;
  let placement: Placement = CENTRE;
  let width = 1;
  let height = 1;
  let dirtyColours = true;
  let time = 0;

  const pickCallbacks = new Set<(id: string | null) => void>();
  const frameCallbacks = new Set<(dt: number) => void>();
  let resolveFirst: () => void = () => undefined;
  const firstFrame = new Promise<void>((resolve) => {
    resolveFirst = resolve;
  });
  let drawn = false;

  // --- Colours -------------------------------------------------------------------------------------------------
  const scratch = new Color();
  const signal = new Color();
  const okColour = new Color();
  const warnColour = new Color();

  function shade(base: number, role: 'light' | 'dark'): Color {
    const c = new Color(base);
    return role === 'light'
      ? c.lerp(scratch.set(0xffffff), palette.light ? 0.35 : 0.22)
      : c.lerp(scratch.set(0x000000), 0.72);
  }

  function colourPart(po: PartObj): void {
    const kind = palette.kinds[po.part.kind];
    po.built.tints.forEach((tint, i) => {
      let colour: Color;
      if (tint.role === 'body') colour = new Color(kind);
      else if (tint.role === 'light' || tint.role === 'dark') colour = shade(kind, tint.role);
      else return;
      po.base[i] = colour;
      (tint.material as MeshStandardMaterial).color.copy(colour);
    });
    po.lastFail = 0;
  }

  function applyPalette(): void {
    signal.set(palette.signal);
    okColour.set(palette.ok);
    warnColour.set(palette.warn);
    (ring.material as MeshBasicMaterial).color.set(palette.beacon);
    for (const po of parts.values()) colourPart(po);
    for (const plate of plates) {
      plate.outer.color.set(palette.lineStrong);
      plate.inner.color.set(palette.surface);
    }
    for (const path of paths.values()) {
      path.dotMaterial.color.set(palette.fg);
      if (path.markerMaterial && path.markerKind) path.markerMaterial.color.set(palette.kinds[path.markerKind]);
    }
    const shadowOpacity = palette.light ? 0.3 : 0.55;
    for (const po of parts.values()) po.shadowMaterial.opacity = shadowOpacity;
    (shadowFloor.material as ShadowMaterial).opacity = palette.light ? 0.2 : 0.35;
    dirtyColours = true;
  }

  // --- Building ------------------------------------------------------------------------------------------------
  function pill(className: string, text: string): HTMLElement {
    const el = document.createElement('div');
    el.className = className;
    el.textContent = text;
    el.style.opacity = '0';
    overlay.append(el);
    return el;
  }

  function addPart(id: string, part: Part): void {
    const built = buildKind(part.kind, resources);
    const group = new Group();
    group.position.set(part.x, PLATE, part.z);
    group.visible = false;
    group.add(built.group);
    group.userData.id = id;
    const [fw, fd] = FOOTPRINT[part.kind];
    const top = built.height + 0.5;
    const hit = new Mesh(
      resources.geometry(`hit:${fw}:${fd}:${top}`, () =>
        new BoxGeometry(fw + 0.5, top, fd + 0.5).translate(0, top / 2, 0),
      ),
      hitMaterial,
    );
    hit.userData.id = id;
    group.add(hit);
    scene3.add(group);

    const shadowMaterial = resources.track(
      new MeshBasicMaterial({ map: contactTexture ?? undefined, transparent: true, depthWrite: false, opacity: 0 }),
    );
    const shadow = new Mesh(flat, shadowMaterial);
    shadow.position.set(part.x, SHADOW_Y, part.z);
    shadow.scale.set(fw * 2, 1, fd * 2);
    shadow.visible = false;
    scene3.add(shadow);

    const haloMaterial = resources.track(
      new MeshBasicMaterial({ map: haloTexture ?? undefined, transparent: true, depthWrite: false, opacity: 0 }),
    );
    const halo = new Mesh(flat, haloMaterial);
    const haloSize = Math.max(fw, fd) * 2.5;
    halo.position.set(part.x, HALO_Y, part.z);
    halo.scale.set(haloSize, 1, haloSize);
    halo.visible = false;
    scene3.add(halo);

    const po: PartObj = {
      id,
      part,
      built,
      group,
      hit,
      shadow,
      shadowMaterial,
      halo,
      haloMaterial,
      base: [],
      label: part.label ? pill('world-pill', part.label) : null,
      tag: null,
      lastFail: 0,
      b: null,
      leaving: 0,
    };
    parts.set(id, po);
    colourPart(po);
    shadowMaterial.opacity = 0;
    setShadows(po);
  }

  function setShadows(po: PartObj): void {
    for (const mesh of po.built.meshes) {
      mesh.castShadow = settings.shadowMap;
      mesh.receiveShadow = settings.shadowMap;
    }
  }

  function removePart(po: PartObj): void {
    scene3.remove(po.group);
    scene3.remove(po.shadow);
    scene3.remove(po.halo);
    for (const tint of po.built.tints) resources.release(tint.material);
    resources.release(po.shadowMaterial);
    resources.release(po.haloMaterial);
    po.label?.remove();
    po.tag?.remove();
    tags.delete(po.id);
    parts.delete(po.id);
  }

  function addPath(id: string, from: string, to: string, marker?: Kind): void {
    const a = parts.get(from)?.part;
    const b = parts.get(to)?.part;
    if (!a || !b) return;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    const material = resources.track(
      new MeshBasicMaterial({ color: palette.lineStrong, transparent: true, depthWrite: false }),
    );
    const line = new Mesh(flat, material);
    line.position.set((a.x + b.x) / 2, PATH_Y, (a.z + b.z) / 2);
    line.scale.set(length, 1, 0.09);
    line.rotation.y = Math.atan2(-dz, dx);
    scene3.add(line);

    const dotMaterial = resources.track(new MeshBasicMaterial({ color: palette.fg, transparent: true, opacity: 0 }));
    const dotGeometry = resources.geometry('dot', () => new SphereGeometry(0.15, 12, 8));
    const dots: Mesh[] = [];
    for (let i = 0; i < MAX_DOTS; i++) {
      const dot = new Mesh(dotGeometry, dotMaterial);
      dot.visible = false;
      scene3.add(dot);
      dots.push(dot);
    }

    let markerMesh: Mesh | null = null;
    let markerMaterial: MeshBasicMaterial | null = null;
    if (marker) {
      markerMaterial = resources.track(new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
      markerMesh = new Mesh(
        resources.geometry('marker', () => new CylinderGeometry(0.32, 0.32, 0.14, 6).translate(0, 0.07, 0)),
        markerMaterial,
      );
      markerMesh.position.set((a.x + b.x) / 2, PATH_Y, (a.z + b.z) / 2);
      markerMesh.visible = false;
      scene3.add(markerMesh);
    }
    paths.set(id, {
      id,
      from,
      to,
      line,
      material,
      dotMaterial,
      dots,
      marker: markerMesh,
      markerMaterial,
      markerKind: marker ?? null,
      length,
    });
  }

  function removePath(path: PathObj): void {
    scene3.remove(path.line);
    for (const dot of path.dots) scene3.remove(dot);
    if (path.marker) scene3.remove(path.marker);
    resources.release(path.material);
    resources.release(path.dotMaterial);
    if (path.markerMaterial) resources.release(path.markerMaterial);
    paths.delete(path.id);
  }

  function addPlates(scene: Scene): void {
    for (const spec of options.plates ?? []) {
      const box = boxAround(scene, spec.ids, 0.9);
      const w = box.x1 - box.x0;
      const d = box.z1 - box.z0;
      const outer = resources.track(new MeshBasicMaterial({ color: palette.lineStrong, transparent: true }));
      const inner = resources.track(new MeshBasicMaterial({ color: palette.surface, transparent: true }));
      const group = new Group();
      group.position.set((box.x0 + box.x1) / 2, 0, (box.z0 + box.z1) / 2);
      group.add(
        new Mesh(
          resources.geometry(`plate:${w}:${d}:o`, () => roundedBlock(w, 0.1, d, 0.7, 0.02)),
          outer,
        ),
      );
      group.add(
        new Mesh(
          resources.geometry(`plate:${w}:${d}:i`, () => roundedBlock(w - 0.14, PLATE, d - 0.14, 0.63, 0.02)),
          inner,
        ),
      );
      group.visible = false;
      scene3.add(group);
      plates.push({
        ids: spec.ids,
        group,
        outer,
        inner,
        caption: pill('world-pill is-plate', spec.name),
        x: box.x0 + 0.4,
        z: box.z1,
      });
    }
  }

  function clearPlates(): void {
    for (const plate of plates) {
      scene3.remove(plate.group);
      resources.release(plate.outer);
      resources.release(plate.inner);
      plate.caption.remove();
    }
    plates.length = 0;
  }

  function setScene(scene: Scene, opts: { instant?: boolean } = {}): void {
    sceneData = scene;
    for (const [id, po] of [...parts]) {
      if (scene.parts[id]) continue;
      if (opts.instant) removePart(po);
      else po.leaving = 1;
    }
    for (const [id, path] of [...paths]) {
      if (!scene.paths[id]) removePath(path);
    }
    for (const [id, part] of Object.entries(scene.parts)) {
      const have = parts.get(id);
      if (have) have.leaving = 0;
      else addPart(id, part);
    }
    for (const [id, [from, to, marker]] of Object.entries(scene.paths)) {
      if (!paths.has(id)) addPath(id, from, to, marker);
    }
    clearPlates();
    addPlates(scene);
    applyPalette();
  }

  // --- Camera and size -----------------------------------------------------------------------------------------
  function applyView(): void {
    const aspect = width / height;
    const d = fitDistance(cameraData.distance, aspect, phoneCamera) / Math.max(0.05, placement.scale);
    const [x, y, z] = cameraPosition({ ...cameraData, distance: d });
    camera.position.set(x, y, z);
    camera.lookAt(cameraData.target[0], LOOK_Y, cameraData.target[1]);
    camera.aspect = aspect;
    // Shifting the view window moves the world on the stage without drawing a bigger picture.
    camera.setViewOffset(width, height, -placement.x * width, -placement.y * height, width, height);
    camera.updateMatrixWorld();
    const opacity = String(dimOpacity(placement.dim));
    canvas.style.opacity = opacity;
    overlay.style.opacity = opacity;
  }

  function resize(): void {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    width = w;
    height = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, settings.maxPixelRatio));
    renderer.setSize(w, h, false);
    applyView();
  }

  function setCamera(next: Camera, phone = false): void {
    cameraData = next;
    phoneCamera = phone;
    applyView();
  }

  function setPlacement(next: Placement): void {
    placement = next;
    applyView();
  }

  function setAside(amount: number, phone = false): void {
    setPlacement(lerpPlacement(CENTRE, asidePlacement(phone), amount));
  }

  // --- Applying a blended state --------------------------------------------------------------------------------
  const point = new Vector3();

  function place(el: HTMLElement, x: number, y: number, z: number, opacity: number, above: boolean): void {
    point.set(x, y, z).project(camera);
    const showing = opacity > 0.01 && point.z > -1 && point.z < 1;
    el.style.opacity = showing ? opacity.toFixed(2) : '0';
    if (!showing) return;
    const px = (point.x * 0.5 + 0.5) * width;
    const py = (-point.y * 0.5 + 0.5) * height;
    el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, ${above ? '-100%' : '0'})`;
  }

  function applyPart(po: PartObj, b: BlendedPart): void {
    po.b = b;
    const rise = po.leaving > 0 ? Math.min(b.rise, po.leaving) : b.rise;
    const standing = rise > 0.002;
    po.group.visible = standing;
    po.shadow.visible = standing;
    if (!standing) {
      po.halo.visible = false;
      return;
    }
    const grow = 0.85 + 0.15 * rise;
    po.group.scale.set(grow, Math.max(rise, 0.001), grow);

    // Failure mixes the part towards red; anything else keeps its colour.
    if (Math.abs(b.fail - po.lastFail) > 0.004 || dirtyColours) {
      po.built.tints.forEach((tint, i) => {
        const base = po.base[i];
        if (!base) return;
        const material = tint.material as MeshStandardMaterial;
        if (b.fail > 0.004) material.color.copy(base).lerp(signal, b.fail);
        else material.color.copy(base);
      });
      po.lastFail = b.fail;
    }
    for (const tint of po.built.tints) tint.material.opacity = b.opacity;
    po.shadowMaterial.opacity = (palette.light ? 0.3 : 0.55) * b.opacity * rise;

    const halo = b.ok + b.busy + b.fail;
    if (halo > 0.01) {
      scratch.setRGB(0, 0, 0);
      scratch.r = (okColour.r * b.ok + warnColour.r * b.busy + signal.r * b.fail) / halo;
      scratch.g = (okColour.g * b.ok + warnColour.g * b.busy + signal.g * b.fail) / halo;
      scratch.b = (okColour.b * b.ok + warnColour.b * b.busy + signal.b * b.fail) / halo;
      po.haloMaterial.color.copy(scratch);
      po.haloMaterial.opacity = Math.min(1, halo) * 0.9 * rise;
      po.halo.visible = true;
    } else {
      po.halo.visible = false;
    }
  }

  function applyPaths(state: Blended): void {
    for (const path of paths.values()) {
      const b = state.paths[path.id];
      const from = parts.get(path.from)?.b;
      const to = parts.get(path.to)?.b;
      if (!b || !from || !to) continue;
      const presence = Math.min(from.rise, to.rise) * Math.min(from.opacity, to.opacity);
      path.line.visible = presence > 0.01;
      path.material.opacity = presence * (0.55 + 0.45 * Math.max(b.on, b.fail));
      path.material.color.set(palette.lineStrong).lerp(scratch.set(palette.muted), b.on).lerp(signal, b.fail);
      path.dotMaterial.color.set(palette.fg).lerp(signal, b.fail);
      path.dotMaterial.opacity = presence * Math.max(b.on, b.fail);
      if (path.marker && path.markerMaterial) {
        path.marker.visible = presence > 0.01;
        path.markerMaterial.opacity = presence;
      }
    }
  }

  function moveDots(state: Blended): void {
    const flow = state.flow;
    for (const path of paths.values()) {
      const b = state.paths[path.id];
      const showing = !!b && path.dotMaterial.opacity > 0.01 && path.length > 0;
      const a = parts.get(path.from)?.part;
      const to = parts.get(path.to)?.part;
      const count =
        showing && a && to ? Math.max(1, Math.min(MAX_DOTS, Math.round((path.length * flow) / DOT_SPEED))) : 0;
      for (let i = 0; i < MAX_DOTS; i++) {
        const dot = path.dots[i];
        if (i >= count || !a || !to) {
          dot.visible = false;
          continue;
        }
        const travelled = options.reduced ? i / count : (time * DOT_SPEED) / path.length + i / count;
        const u = travelled - Math.floor(travelled);
        dot.position.set(a.x + (to.x - a.x) * u, PATH_Y + 0.16, a.z + (to.z - a.z) * u);
        dot.visible = true;
      }
    }
  }

  function updatePills(state: Blended): void {
    for (const po of parts.values()) {
      const b = po.b;
      if (!b || !po.group.visible) {
        if (po.label) po.label.style.opacity = '0';
        continue;
      }
      const [, fd] = FOOTPRINT[po.part.kind];
      if (po.label)
        place(po.label, po.part.x, PLATE, po.part.z + fd / 2 + 0.1, b.opacity * Math.min(1, b.rise * 1.5), false);
    }
    for (const [id, tag] of tags) {
      if (!state.tags[id]) tag.style.opacity = '0';
    }
    for (const [id, t] of Object.entries(state.tags)) {
      const po = parts.get(id);
      if (!po || !po.b) continue;
      let el = tags.get(id);
      if (!el) {
        el = pill('world-tag', t.text);
        tags.set(id, el);
        po.tag = el;
      }
      if (el.textContent !== t.text) el.textContent = t.text;
      place(el, po.part.x, PLATE + po.built.height * Math.max(po.b.rise, 0.001) + 0.35, po.part.z, t.opacity, true);
    }
    for (const plate of plates) {
      let presence = 0;
      for (const id of plate.ids) presence = Math.max(presence, parts.get(id)?.b?.rise ?? 0);
      plate.group.visible = presence > 0.002;
      plate.group.scale.set(1, Math.max(presence, 0.001), 1);
      plate.outer.opacity = presence;
      plate.inner.opacity = presence;
      place(plate.caption, plate.x, PLATE, plate.z + 0.15, presence, false);
    }
  }

  function setState(state: State, opts: { from?: State; mix?: number; stagger?: number } = {}): void {
    if (!sceneData) return;
    blended = blendState(sceneData, opts.from ?? state, state, opts.mix ?? 1, opts.stagger);
  }

  function applyBlended(): void {
    if (!blended) return;
    for (const [id, b] of Object.entries(blended.parts)) {
      const po = parts.get(id);
      if (po) applyPart(po, b);
    }
    applyPaths(blended);
    moveDots(blended);
    updatePills(blended);
    dirtyColours = false;
    // Parts that left the scene sink, then go.
    for (const po of [...parts.values()]) {
      if (po.leaving > 0) {
        po.leaving -= 0.06;
        po.group.scale.y = Math.max(0.001, po.leaving);
        if (po.leaving <= 0) removePart(po);
      }
    }
  }

  // --- Picking -------------------------------------------------------------------------------------------------
  const raycaster = new Raycaster();
  const pointer = new Vector2();

  function pick(clientX: number, clientY: number): string | null {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -(((clientY - rect.top) / rect.height) * 2 - 1));
    raycaster.setFromCamera(pointer, camera);
    const targets: Mesh[] = [];
    for (const po of parts.values())
      if (po.group.visible && po.leaving === 0 && (po.b?.rise ?? 0) > 0.5) targets.push(po.hit);
    const hits = raycaster.intersectObjects(targets, false);
    const id = hits[0]?.object.userData.id;
    return typeof id === 'string' ? id : null;
  }

  function onClick(event: MouseEvent): void {
    const id = pick(event.clientX, event.clientY);
    for (const callback of [...pickCallbacks]) callback(id);
  }

  function onMove(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    canvas.style.cursor = pick(event.clientX, event.clientY) ? 'pointer' : '';
  }

  function partScreenRect(id: string): ScreenRect | null {
    const po = parts.get(id);
    if (!po || !po.group.visible) return null;
    const [fw, fd] = FOOTPRINT[po.part.kind];
    const rect = canvas.getBoundingClientRect();
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const dx of [-0.5, 0.5]) {
      for (const dz of [-0.5, 0.5]) {
        for (const dy of [0, po.built.height]) {
          point.set(po.part.x + dx * fw, PLATE + dy, po.part.z + dz * fd).project(camera);
          const px = (point.x * 0.5 + 0.5) * rect.width + rect.left;
          const py = (-point.y * 0.5 + 0.5) * rect.height + rect.top;
          x0 = Math.min(x0, px);
          y0 = Math.min(y0, py);
          x1 = Math.max(x1, px);
          y1 = Math.max(y1, py);
        }
      }
    }
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  }

  function setSelected(id: string | null): void {
    selected = id && parts.has(id) ? id : null;
    ring.visible = selected !== null;
  }

  // --- The loop ------------------------------------------------------------------------------------------------
  let raf = 0;
  let running = false;
  let onScreen = true;
  let tabVisible = !document.hidden;
  let disposed = false;
  let lost = false;
  let lastDraw = 0;
  let windowStart = 0;
  let windowFrames = 0;
  let watchdog: Watchdog = createWatchdog(level);

  function applyQuality(): void {
    const shadows = settings.shadowMap;
    renderer.shadowMap.enabled = shadows;
    sun.castShadow = shadows;
    shadowFloor.visible = shadows;
    for (const po of parts.values()) {
      setShadows(po);
      for (const tint of po.built.tints) tint.material.needsUpdate = true;
    }
    resize();
  }

  function setLevel(next: Level): void {
    if (next === level) return;
    level = next;
    settings = settingsFor(level);
    applyQuality();
    options.onLevel?.(level);
  }

  function measure(now: number): void {
    if (windowStart === 0) {
      windowStart = now;
      windowFrames = 0;
      return;
    }
    windowFrames++;
    const elapsed = now - windowStart;
    if (elapsed < WINDOW_MS) return;
    watchdog = stepWatchdog(watchdog, (windowFrames * 1000) / elapsed);
    windowStart = now;
    windowFrames = 0;
    setLevel(watchdog.level);
  }

  function frame(now: number): void {
    raf = requestAnimationFrame(frame);
    const minGap = settings.fps >= 60 ? 0 : 1000 / settings.fps - 3;
    if (lastDraw !== 0 && now - lastDraw < minGap) return;
    const dt = lastDraw === 0 ? 16 : Math.min(100, now - lastDraw);
    lastDraw = now;
    if (!options.reduced) time += dt / 1000;
    for (const callback of [...frameCallbacks]) callback(dt);

    if (selected) {
      const po = parts.get(selected);
      if (po) {
        const [fw, fd] = FOOTPRINT[po.part.kind];
        const pulse = options.reduced ? 1 : 1 + 0.06 * Math.sin(time * 4);
        const size = Math.max(fw, fd) * 0.78 * pulse;
        ring.position.set(po.part.x, ring.position.y, po.part.z);
        ring.scale.set(size, 1, size);
      }
    }
    applyBlended();
    renderer.render(scene3, camera);
    measure(now);
    if (!drawn) {
      drawn = true;
      resolveFirst();
    }
  }

  function sync(): void {
    const should = onScreen && tabVisible && !disposed && !lost;
    if (should && !running) {
      running = true;
      lastDraw = 0;
      windowStart = 0;
      raf = requestAnimationFrame(frame);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const visibility = new IntersectionObserver(
    (entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
      sync();
    },
    { rootMargin: '120px' },
  );
  visibility.observe(canvas);
  const onVisibility = () => {
    tabVisible = !document.hidden;
    sync();
  };
  document.addEventListener('visibilitychange', onVisibility);
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    sync();
    options.onLost?.();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('pointermove', onMove);

  applyPalette();
  applyQuality();
  sync();

  return {
    setScene,
    setState,
    setCamera,
    setPlacement,
    setAside,
    setSelected,
    onPick(callback) {
      pickCallbacks.add(callback);
      return () => pickCallbacks.delete(callback);
    },
    onFrame(callback) {
      frameCallbacks.add(callback);
      return () => frameCallbacks.delete(callback);
    },
    partScreenRect,
    visibleParts() {
      const out: string[] = [];
      for (const po of parts.values())
        if (po.group.visible && po.leaving === 0 && (po.b?.rise ?? 0) > 0.5) out.push(po.id);
      return out;
    },
    refreshTheme() {
      palette = readPalette();
      applyPalette();
    },
    firstFrame,
    level: () => level,
    dispose() {
      if (disposed) return;
      disposed = true;
      sync();
      resizeObserver.disconnect();
      visibility.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('pointermove', onMove);
      pickCallbacks.clear();
      frameCallbacks.clear();
      for (const po of [...parts.values()]) removePart(po);
      for (const path of [...paths.values()]) removePath(path);
      clearPlates();
      for (const tag of tags.values()) tag.remove();
      tags.clear();
      scene3.remove(ring);
      resources.disposeAll();
      // No forceContextLoss(): the canvas keeps its context, so the world can start again on the same canvas when the
      // page comes back from the back/forward cache (a lost context would make the next WebGLRenderer fail).
      renderer.dispose();
    },
  };
}
