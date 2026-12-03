import { describe, expect, it } from 'vitest';
import {
  asidePlacement,
  blendState,
  cameraPosition,
  CENTRE,
  clamp,
  currentChapter,
  dimOpacity,
  easeInOut,
  easeOut,
  fitDistance,
  lerp,
  lerpCamera,
  lerpPlacement,
  mergeCamera,
  phaseOf,
  slotPlacement,
  segmentAt,
} from '../src/three/blend';
import {
  createWatchdog,
  decodeLevel,
  encodeLevel,
  FAST_WINDOWS,
  REMEMBER_MS,
  settingsFor,
  startLevel,
  stepWatchdog,
  type Level,
  type Watchdog,
} from '../src/three/quality';
import type { Camera, Scene, State } from '../src/scenes/types';

const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe('easing and lerp', () => {
  it('clamps, lerps and eases between 0 and 1', () => {
    expect(clamp(-3)).toBe(0);
    expect(clamp(7)).toBe(1);
    expect(clamp(5, 2, 4)).toBe(4);
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    near(easeInOut(0.5), 0.5);
    expect(easeInOut(0.1)).toBeLessThan(0.1);
    expect(easeInOut(-1)).toBe(0);
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
  });
});

const camA: Camera = { target: [0, 0], distance: 10, azimuth: -30, elevation: 30 };
const camB: Camera = { target: [10, -4], distance: 30, azimuth: 30, elevation: 60 };

describe('camera', () => {
  it('blends every field and returns the ends at 0 and 1', () => {
    expect(lerpCamera(camA, camB, 0)).toEqual(camA);
    expect(lerpCamera(camA, camB, 1)).toEqual(camB);
    expect(lerpCamera(camA, camB, 0.5)).toEqual({ target: [5, -2], distance: 20, azimuth: 0, elevation: 45 });
  });

  it('merges phone changes over the base camera without changing it', () => {
    const merged = mergeCamera(camA, { distance: 33 });
    expect(merged).toEqual({ ...camA, distance: 33 });
    expect(camA.distance).toBe(10);
    expect(mergeCamera(camA)).toBe(camA);
  });

  it('places the camera on a sphere around its target', () => {
    const [x, y, z] = cameraPosition({ target: [2, 3], distance: 10, azimuth: 0, elevation: 0 });
    near(x, 2);
    near(y, 0);
    near(z, 13);
    const [x2, y2, z2] = cameraPosition({ target: [0, 0], distance: 10, azimuth: 90, elevation: 0 });
    near(x2, 10);
    near(y2, 0);
    near(z2, 0);
    const [x3, y3, z3] = cameraPosition({ target: [0, 0], distance: 10, azimuth: 40, elevation: 90 });
    near(x3, 0);
    near(y3, 10);
    near(z3, 0);
    const [px, py, pz] = cameraPosition(camB);
    near(Math.hypot(px - 10, py, pz + 4), 30);
  });

  it('backs off on narrow stages but never on wide ones or phones', () => {
    expect(fitDistance(20, 1.9, false)).toBe(20);
    expect(fitDistance(20, 1.8, false)).toBe(20);
    near(fitDistance(20, 0.9, false), 40);
    expect(fitDistance(20, 0.5, true)).toBe(20);
    expect(fitDistance(20, 0, false)).toBe(20);
  });
});

describe('placement', () => {
  it('moves aside to the right on wide screens and up on phones', () => {
    const wide = asidePlacement(false);
    expect(wide.x).toBeGreaterThan(0);
    expect(wide.scale).toBeLessThan(1);
    const phone = asidePlacement(true);
    expect(phone.y).toBeLessThan(0);
    expect(phone.x).toBe(0);
    expect(wide.dim).toBe(1);
  });

  it('blends between the centre and aside', () => {
    expect(lerpPlacement(CENTRE, asidePlacement(false), 0)).toEqual(CENTRE);
    expect(lerpPlacement(CENTRE, asidePlacement(false), 1)).toEqual(asidePlacement(false));
    near(lerpPlacement(CENTRE, asidePlacement(false), 0.5).scale, 0.78);
  });

  it('dims the stage to 45 percent', () => {
    expect(dimOpacity(0)).toBe(1);
    near(dimOpacity(1), 0.45);
    near(dimOpacity(2), 0.45);
    near(dimOpacity(-1), 1);
  });
});

const scene: Scene = {
  parts: {
    a: { kind: 'laptop', x: 0, z: 0, name: 'A' },
    b: { kind: 'server', x: 3, z: 0, name: 'B' },
    c: { kind: 'db', x: 6, z: 0, name: 'C' },
    d: { kind: 'cache', x: 9, z: 0, name: 'D' },
  },
  paths: { ab: ['a', 'b'], bc: ['b', 'c'] },
};
const empty: State = {};
const aOnly: State = { parts: { a: 'idle' } };
const all: State = { parts: { a: 'idle', b: 'idle', c: 'idle', d: 'idle' } };

describe('blendState', () => {
  it('is the first state at 0 and the second at 1', () => {
    const start = blendState(scene, empty, all, 0);
    const end = blendState(scene, empty, all, 1);
    for (const id of ['a', 'b', 'c', 'd']) {
      expect(start.parts[id].rise).toBe(0);
      expect(end.parts[id].rise).toBe(1);
      expect(end.parts[id].opacity).toBe(1);
    }
  });

  it('starts rising parts one after another, in scene order', () => {
    const mid = blendState(scene, empty, all, 0.3);
    expect(mid.parts.a.rise).toBeGreaterThan(mid.parts.b.rise);
    expect(mid.parts.b.rise).toBeGreaterThan(mid.parts.c.rise);
    expect(mid.parts.c.rise).toBeGreaterThanOrEqual(mid.parts.d.rise);
    expect(mid.parts.d.rise).toBe(0);
    // Everything stands when the blend is done, with no stagger left over.
    expect(blendState(scene, empty, all, 1).parts.d.rise).toBe(1);
  });

  it('lets a single part use the whole way', () => {
    const half = blendState(scene, empty, aOnly, 0.5);
    near(half.parts.a.rise, 0.5);
  });

  it('sinks parts that go away and keeps those that stay', () => {
    const back = blendState(scene, all, aOnly, 0.5);
    expect(back.parts.a.rise).toBe(1);
    expect(back.parts.b.rise).toBeLessThan(1);
    expect(blendState(scene, all, aOnly, 1).parts.d.rise).toBe(0);
  });

  it('dims to 35 percent without hiding', () => {
    const dim = blendState(scene, all, { parts: { ...all.parts, b: 'dim' } }, 1);
    near(dim.parts.b.opacity, 0.35);
    expect(dim.parts.b.rise).toBe(1);
  });

  it('adds halos and turns a failing part red without hiding it', () => {
    const state: State = { parts: { ...all.parts, b: 'busy', c: 'fail', d: 'ok' } };
    const end = blendState(scene, all, state, 1);
    expect(end.parts.b).toMatchObject({ busy: 1, fail: 0, ok: 0, opacity: 1 });
    expect(end.parts.c).toMatchObject({ fail: 1, opacity: 1 });
    expect(end.parts.d.ok).toBe(1);
    const half = blendState(scene, all, state, 0.5);
    near(half.parts.c.fail, 0.5);
  });

  it('blends paths and the flow rate', () => {
    const from: State = { ...all, paths: { ab: 'on' }, flow: 2 };
    const to: State = { ...all, paths: { bc: 'fail' }, flow: 4 };
    const mid = blendState(scene, from, to, 0.5);
    near(mid.paths.ab.on, 0.5);
    near(mid.paths.bc.fail, 0.5);
    near(mid.flow, 3);
    expect(blendState(scene, from, to, 1).paths.ab.on).toBe(0);
  });

  it('fades a tag in with its part, and swaps changed words through nothing', () => {
    const withTag: State = { ...all, tags: { b: 'hello' } };
    expect(blendState(scene, all, withTag, 0).tags.b).toBeUndefined();
    expect(blendState(scene, all, withTag, 1).tags.b).toEqual({ text: 'hello', opacity: 1 });
    expect(blendState(scene, all, withTag, 0.5).tags.b.opacity).toBeCloseTo(0.5, 6);

    const other: State = { ...all, tags: { b: 'bye' } };
    expect(blendState(scene, withTag, other, 0.25).tags.b.text).toBe('hello');
    expect(blendState(scene, withTag, other, 0.75).tags.b.text).toBe('bye');
    expect(blendState(scene, withTag, other, 0.5).tags.b).toBeUndefined();
    expect(blendState(scene, withTag, withTag, 0.5).tags.b).toEqual({ text: 'hello', opacity: 1 });

    // No tag for a part that is not there.
    expect(blendState(scene, empty, { tags: { b: 'x' } }, 1).tags.b).toBeUndefined();
  });

  it('gives the same picture from either end of a swap', () => {
    expect(blendState(scene, all, aOnly, 1).parts.b.rise).toBe(blendState(scene, aOnly, all, 0).parts.b.rise);
  });
});

describe('segmentAt', () => {
  it('walks through a sequence of keyframes', () => {
    expect(segmentAt(1, 0.7)).toEqual({ index: 0, t: 0 });
    expect(segmentAt(4, 0)).toEqual({ index: 0, t: 0 });
    expect(segmentAt(4, 1)).toEqual({ index: 2, t: 1 });
    const mid = segmentAt(4, 0.5);
    expect(mid.index).toBe(1);
    near(mid.t, 0.5);
    expect(segmentAt(4, 5)).toEqual({ index: 2, t: 1 });
  });
});

describe('phaseOf', () => {
  // A window 800 tall under a 60 top bar: the stage is 740 tall. A chapter 1540 tall pins for 800.
  const box = { top: 2000, height: 1540 };
  const vh = 800;
  const topH = 60;

  it('starts to play when the top reaches the bottom of the window and finishes at the top bar', () => {
    expect(phaseOf(box, 1200, vh, topH).play).toBe(0);
    near(phaseOf(box, 1200 + 370, vh, topH).play, 0.5);
    expect(phaseOf(box, 2000 - topH, vh, topH).play).toBe(1);
    expect(phaseOf(box, 3000, vh, topH).play).toBe(1);
  });

  it('shows the words and runs the beats only once the chapter is pinned', () => {
    const atPin = phaseOf(box, 2000 - topH, vh, topH);
    expect(atPin.read).toBe(0);
    expect(atPin.dwell).toBe(0);
    near(phaseOf(box, 2000 - topH + 160, vh, topH).read, 0.5);
    expect(phaseOf(box, 2000 - topH + 400, vh, topH).read).toBe(1);
    near(phaseOf(box, 2000 - topH + 400, vh, topH).dwell, 0.5);
    expect(phaseOf(box, 2000 - topH + 800, vh, topH).dwell).toBe(1);
  });

  it('fades the words out while the chapter leaves', () => {
    expect(phaseOf(box, 2000 - topH + 800, vh, topH).exit).toBe(0);
    near(phaseOf(box, 2000 - topH + 800 + 120, vh, topH).exit, 0.5);
    expect(phaseOf(box, 2000 - topH + 800 + 300, vh, topH).exit).toBe(1);
  });

  it('picks the last chapter that started playing', () => {
    const at = (y: number) =>
      currentChapter([0, 1, 2].map((i) => phaseOf({ top: 1000 + i * 1000, height: 1000 }, y, vh, topH)));
    expect(at(0)).toBe(-1);
    expect(at(300)).toBe(0);
    expect(at(1300)).toBe(1);
    expect(at(5000)).toBe(2);
  });
});

describe('quality ladder', () => {
  it('gets lighter with every level and keeps antialiasing for the renderer to switch on at all of them', () => {
    const levels = [0, 1, 2, 3].map((l) => settingsFor(l as Level));
    expect(levels.map((s) => s.maxPixelRatio)).toEqual([2, 1.5, 1.25, 1]);
    expect(levels.map((s) => s.shadowMap)).toEqual([true, false, false, false]);
    expect(levels.map((s) => s.lite)).toEqual([false, true, true, true]);
    expect(levels.map((s) => s.fps)).toEqual([60, 60, 60, 30]);
  });

  it('starts at 1 on modest phones and at 0 elsewhere, unless a level is remembered', () => {
    expect(startLevel({ phone: false, cores: 8, memory: 8 }, null)).toBe(0);
    expect(startLevel({ phone: false, cores: 2, memory: 2 }, null)).toBe(0);
    expect(startLevel({ phone: true, cores: 8, memory: 8 }, null)).toBe(0);
    expect(startLevel({ phone: true, cores: 4, memory: 8 }, null)).toBe(1);
    expect(startLevel({ phone: true, cores: 8, memory: 4 }, null)).toBe(1);
    expect(startLevel({ phone: true, saveData: true }, null)).toBe(1);
    expect(startLevel({ phone: true }, null)).toBe(0);
    expect(startLevel({ phone: true, cores: 2 }, 3)).toBe(3);
    expect(startLevel({ phone: false }, 2)).toBe(2);
  });

  it('remembers a level for 12 hours', () => {
    const now = 1_700_000_000_000;
    expect(decodeLevel(encodeLevel(2, now), now + 1000)).toBe(2);
    expect(decodeLevel(encodeLevel(0, now), now + REMEMBER_MS)).toBe(0);
    expect(decodeLevel(encodeLevel(2, now), now + REMEMBER_MS + 1)).toBeNull();
    expect(decodeLevel(encodeLevel(2, now), now - 1)).toBeNull();
    expect(decodeLevel(null, now)).toBeNull();
    expect(decodeLevel('9:123', now)).toBeNull();
    expect(decodeLevel('junk', now)).toBeNull();
  });
});

describe('watchdog', () => {
  const warm = (level: Level): Watchdog => stepWatchdog(createWatchdog(level), 60);

  it('ignores the first window', () => {
    const w = stepWatchdog(createWatchdog(0), 5);
    expect(w.level).toBe(0);
    expect(w.slow).toBe(0);
  });

  it('steps down after two slow windows in a row, not one', () => {
    let w = stepWatchdog(warm(0), 30);
    expect(w.level).toBe(0);
    w = stepWatchdog(w, 30);
    expect(w.level).toBe(1);
    expect(w.slow).toBe(0);
  });

  it('a good window between two slow ones starts the count again', () => {
    let w = stepWatchdog(warm(0), 30);
    w = stepWatchdog(w, 60);
    w = stepWatchdog(w, 30);
    expect(w.level).toBe(0);
  });

  it('never goes past the lowest level', () => {
    let w = warm(3);
    for (let i = 0; i < 10; i++) w = stepWatchdog(w, 10);
    expect(w.level).toBe(3);
  });

  it('steps back up only after a long fast spell', () => {
    let w = warm(2);
    for (let i = 0; i < FAST_WINDOWS - 1; i++) w = stepWatchdog(w, 60);
    expect(w.level).toBe(2);
    w = stepWatchdog(w, 60);
    expect(w.level).toBe(1);
  });

  it('counts 30 frames a second as fast at level 3, where that is the cap', () => {
    let w = warm(3);
    for (let i = 0; i < FAST_WINDOWS; i++) w = stepWatchdog(w, 30);
    expect(w.level).toBe(2);
  });

  it('does not bounce: a step up that fails is not tried again', () => {
    let w = warm(2);
    for (let i = 0; i < FAST_WINDOWS; i++) w = stepWatchdog(w, 60);
    expect(w.level).toBe(1);
    w = stepWatchdog(stepWatchdog(w, 20), 20);
    expect(w.level).toBe(2);
    expect(w.blockUp).toBe(true);
    for (let i = 0; i < FAST_WINDOWS * 2; i++) w = stepWatchdog(w, 60);
    expect(w.level).toBe(2);
  });

  it('forgives a step up that held for ten seconds', () => {
    let w = warm(2);
    for (let i = 0; i < FAST_WINDOWS; i++) w = stepWatchdog(w, 60);
    for (let i = 0; i < FAST_WINDOWS / 2; i++) w = stepWatchdog(w, 60);
    expect(w.steppedUp).toBe(false);
    w = stepWatchdog(stepWatchdog(w, 20), 20);
    expect(w.blockUp).toBe(false);
  });
});

describe('slotPlacement', () => {
  const stage = { x: 0, y: 60, w: 1400, h: 700 };

  it('stands the world over a slot on the right of a wide stage, smaller than the stage', () => {
    const p = slotPlacement({ x: 700, y: 160, w: 560, h: 400 }, stage);
    near(p.x, (980 - 700) / 1400);
    near(p.y, (360 - 410) / 700);
    near(p.scale, (560 / 1400) * 1.1);
    expect(p.dim).toBe(0);
  });

  it('fills a phone stage with a slot as wide as the screen, and keeps the world from growing past it', () => {
    const phone = { x: 0, y: 60, w: 390, h: 700 };
    const p = slotPlacement({ x: 16, y: 500, w: 358, h: 300 }, phone);
    near(p.x, 0);
    expect(p.y).toBeGreaterThan(0);
    expect(p.scale).toBeLessThanOrEqual(1);
    expect(slotPlacement({ x: 0, y: 0, w: 5000, h: 10 }, phone).scale).toBe(1);
    expect(slotPlacement({ x: 0, y: 0, w: 1, h: 10 }, phone).scale).toBe(0.25);
  });

  it('survives an empty stage', () => {
    const p = slotPlacement({ x: 0, y: 0, w: 10, h: 10 }, { x: 0, y: 0, w: 0, h: 0 });
    expect(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.scale)).toBe(true);
  });
});
