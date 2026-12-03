// Pure maths for the landing world: easing, camera and placement blending, the blend of two states, and where
// the reader is on the scroll timeline. No three.js and no DOM, so all of it is unit-tested (tests/blend.test.ts).
import type { Camera, Scene, State, Status } from '../scenes/types';

export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Smoothstep: slow start, slow end. */
export function easeInOut(t: number): number {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
}

export function easeOut(t: number): number {
  const x = 1 - clamp(t);
  return 1 - x * x * x;
}

// --- Camera ---------------------------------------------------------------------------------------------------

export function lerpCamera(a: Camera, b: Camera, t: number): Camera {
  return {
    target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t)],
    distance: lerp(a.distance, b.distance, t),
    azimuth: lerp(a.azimuth, b.azimuth, t),
    elevation: lerp(a.elevation, b.elevation, t),
  };
}

export function mergeCamera(base: Camera, over?: Partial<Camera>): Camera {
  return over ? { ...base, ...over } : base;
}

const rad = (deg: number): number => (deg * Math.PI) / 180;

/** The camera's position, from its target on the floor. */
export function cameraPosition(cam: Camera): [x: number, y: number, z: number] {
  const az = rad(cam.azimuth);
  const el = rad(cam.elevation);
  const flat = cam.distance * Math.cos(el);
  return [cam.target[0] + flat * Math.sin(az), cam.distance * Math.sin(el), cam.target[1] + flat * Math.cos(az)];
}

// The cameras in src/scenes/landing.ts are framed for a wide stage (about 1.8 wide for every 1 tall) and, with the
// `cameraPhone` changes, for a phone. In between (a tablet, a narrow window) the camera backs off to keep the width.
const REFERENCE_ASPECT = 1.8;

export function fitDistance(distance: number, aspect: number, phone: boolean): number {
  if (phone || aspect <= 0) return distance;
  return distance * Math.max(1, REFERENCE_ASPECT / aspect);
}

// --- Placement: where the world stands on the stage -----------------------------------------------------------

/** x and y are fractions of the stage's width and height (y grows downwards); scale 1 fills the stage; dim 1 is the
 *  dimmed look used while a chapter's words are read. */
export interface Placement {
  x: number;
  y: number;
  scale: number;
  dim: number;
}

export const CENTRE: Placement = { x: 0, y: 0, scale: 1, dim: 0 };

/** Aside: to the right on wide screens, up and smaller on phones. */
export function asidePlacement(phone: boolean): Placement {
  return phone ? { x: 0, y: -0.2, scale: 1, dim: 1 } : { x: 0.225, y: 0, scale: 0.56, dim: 1 };
}

export function lerpPlacement(a: Placement, b: Placement, t: number): Placement {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    scale: lerp(a.scale, b.scale, t),
    dim: lerp(a.dim, b.dim, t),
  };
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Where to stand the world so that it sits over `slot` (the empty place in the page that the still picture fills)
 * on a stage. Both boxes are in the same coordinates. The world is fitted to the slot's width.
 */
export function slotPlacement(slot: Box, stage: Box): Placement {
  const sw = Math.max(1, stage.w);
  const sh = Math.max(1, stage.h);
  return {
    x: (slot.x + slot.w / 2 - (stage.x + sw / 2)) / sw,
    y: (slot.y + slot.h / 2 - (stage.y + sh / 2)) / sh,
    scale: clamp((slot.w / sw) * 1.1, 0.25, 1),
    dim: 0,
  };
}

/** The opacity of the stage for a dim amount: full at 0, 45 % at 1. */
export const dimOpacity = (dim: number): number => lerp(1, 0.45, clamp(dim));

// --- Blending two states --------------------------------------------------------------------------------------

export interface BlendedPart {
  /** 0 = under the floor, 1 = standing. Parts rise out of the floor and sink back into it. */
  rise: number;
  opacity: number;
  /** Halo amounts, 0 to 1. `fail` also turns the part red. */
  ok: number;
  busy: number;
  fail: number;
}

export interface BlendedTag {
  text: string;
  opacity: number;
}

export interface Blended {
  parts: Record<string, BlendedPart>;
  /** `on` = dots travelling, `fail` = red. Both 0 is a plain line. */
  paths: Record<string, { on: number; fail: number }>;
  tags: Record<string, BlendedTag>;
  flow: number;
}

const OPACITY: Record<Status, number> = { idle: 1, ok: 1, busy: 1, fail: 1, dim: 0.35, hidden: 0 };

const statusOf = (state: State, id: string): Status => state.parts?.[id] ?? 'hidden';

/** How much of the stagger window is spent waiting. Parts that change presence start one after another. */
export const DEFAULT_STAGGER = 0.55;

/**
 * The state between `from` and `to`. t = 0 is `from`, t = 1 is `to`. Parts that rise or sink start one after another
 * in the order they are listed in the scene (path order), spread over `stagger` of the way.
 */
export function blendState(scene: Scene, from: State, to: State, t: number, stagger = DEFAULT_STAGGER): Blended {
  const ids = Object.keys(scene.parts);
  const changing = ids.filter((id) => (statusOf(from, id) === 'hidden') !== (statusOf(to, id) === 'hidden'));
  const e = easeInOut(t);
  // One part that rises has the whole way to itself; several share it.
  const spread = changing.length > 1 ? Math.min(stagger, 0.95) : 0;
  const parts: Record<string, BlendedPart> = {};

  for (const id of ids) {
    const a = statusOf(from, id);
    const b = statusOf(to, id);
    let local = e;
    const rank = changing.indexOf(id);
    if (rank >= 0) {
      const start = (spread * rank) / Math.max(1, changing.length - 1);
      local = easeInOut((t - start) / (1 - spread));
    }
    parts[id] = {
      rise: lerp(a === 'hidden' ? 0 : 1, b === 'hidden' ? 0 : 1, local),
      opacity: lerp(OPACITY[a], OPACITY[b], local),
      ok: lerp(a === 'ok' ? 1 : 0, b === 'ok' ? 1 : 0, local),
      busy: lerp(a === 'busy' ? 1 : 0, b === 'busy' ? 1 : 0, local),
      fail: lerp(a === 'fail' ? 1 : 0, b === 'fail' ? 1 : 0, local),
    };
  }

  const paths: Blended['paths'] = {};
  for (const id of Object.keys(scene.paths)) {
    const a = from.paths?.[id];
    const b = to.paths?.[id];
    paths[id] = {
      on: lerp(a === 'on' ? 1 : 0, b === 'on' ? 1 : 0, e),
      fail: lerp(a === 'fail' ? 1 : 0, b === 'fail' ? 1 : 0, e),
    };
  }

  // A tag fades out, changes its words, and fades in. A tag of a part that is not there stays away.
  const tags: Record<string, BlendedTag> = {};
  const tagIds = new Set([...Object.keys(from.tags ?? {}), ...Object.keys(to.tags ?? {})]);
  for (const id of tagIds) {
    const a = from.tags?.[id];
    const b = to.tags?.[id];
    const part = parts[id];
    if (!part) continue;
    let text: string;
    let amount: number;
    if (a !== undefined && b !== undefined) {
      if (a === b) {
        text = b;
        amount = 1;
      } else {
        text = e < 0.5 ? a : b;
        amount = Math.abs(2 * e - 1);
      }
    } else if (b !== undefined) {
      text = b;
      amount = e;
    } else {
      text = a ?? '';
      amount = 1 - e;
    }
    const opacity = amount * part.opacity;
    if (opacity > 0.01 && text) tags[id] = { text, opacity };
  }

  return { parts, paths, tags, flow: lerp(from.flow ?? 0, to.flow ?? 0, e) };
}

/**
 * Which two keyframes of a sequence are showing at progress `d` (0 to 1 over the whole sequence), and how far
 * between them. A sequence of one keyframe is always at that keyframe.
 */
export function segmentAt(count: number, d: number): { index: number; t: number } {
  const segments = count - 1;
  if (segments <= 0) return { index: 0, t: 0 };
  const x = clamp(d) * segments;
  const index = Math.min(segments - 1, Math.floor(x));
  return { index, t: x - index };
}

// --- Scroll timeline ------------------------------------------------------------------------------------------

/** How much of a screen of scrolling the words take to rise in once a chapter is pinned. */
export const READ_RISE = 0.4;
/** How much of a screen the words take to fade out as the chapter leaves. */
export const EXIT_FADE = 0.3;

export interface ChapterBox {
  /** Distance from the top of the document to the chapter's top, in px. */
  top: number;
  height: number;
}

export interface Phase {
  /** 0 when the chapter's top is at the bottom of the screen, 1 when it reaches the top: the world blends. */
  play: number;
  /** 0 to 1 over the first READ_RISE of a screen once pinned: the words rise in and the world moves aside. */
  read: number;
  /** 0 to 1 over the whole time the chapter stays pinned. */
  dwell: number;
  /** 0 to 1 as the chapter leaves the screen: the words fade out. */
  exit: number;
}

/**
 * Where the reader is in a chapter. The chapter is a tall box; a child as tall as the stage sticks to the top
 * (below the top bar, `topH`) while the box scrolls past it. `vh` is the height of the window.
 */
export function phaseOf(box: ChapterBox, scrollY: number, vh: number, topH: number): Phase {
  const stage = Math.max(1, vh - topH);
  const play = clamp((scrollY + vh - box.top) / stage);
  const past = scrollY + topH - box.top;
  const pinned = Math.max(1, box.height - stage);
  const bottom = box.top + box.height - scrollY;
  return {
    play,
    read: clamp(past / (READ_RISE * vh)),
    dwell: clamp(past / pinned),
    exit: clamp((vh - bottom) / (EXIT_FADE * vh)),
  };
}

/** The last chapter that has started to play, or -1 while the hero is still the whole picture. */
export function currentChapter(phases: readonly Phase[]): number {
  let current = -1;
  phases.forEach((p, i) => {
    if (p.play > 0) current = i;
  });
  return current;
}
