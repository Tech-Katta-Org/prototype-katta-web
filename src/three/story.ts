// The scroll story. The chapters are tall boxes; the scroll position is the animation, so there are no timers:
// scrolling down plays the world forwards and scrolling up plays it backwards. Per chapter there are two phases
// (see docs/landing.md section 2.3): first the world blends from the previous chapter to this one while the old
// words have gone; then the chapter's words are pinned and rise in while the world stands aside and dims.
// The only thing on a clock is the hero's build-up when the page loads.
import type { Camera, State, Step } from '../scenes/types';
import {
  asidePlacement,
  CENTRE,
  currentChapter,
  easeInOut,
  lerpCamera,
  lerpPlacement,
  mergeCamera,
  phaseOf,
  segmentAt,
  slotPlacement,
} from './blend';
import type { Box, ChapterBox, Phase, Placement } from './blend';
import type { World } from './world';

export interface StoryOptions {
  world: World;
  /** What the hero shows before the first chapter starts to play. */
  hero: Step;
  /** The empty place in the hero where the world stands (the still picture's figure). */
  slot: HTMLElement;
  /** True on phone-sized screens. */
  phone: () => boolean;
  /** Called with the chapter in play (-1 while the hero is showing) when it changes. */
  onChapter?: (index: number) => void;
  /** Called with the ids of the parts that are showing, when that changes. */
  onParts?: (ids: string[]) => void;
}

export interface Story {
  /** Measure the page again (after a resize or when fonts or images have changed the layout). */
  refresh(): void;
  chapter(): number;
  dispose(): void;
}

/** The hero builds one part every 120 ms. */
const BUILD_GAP_MS = 120;
/** How long one part takes to rise. */
const RISE_MS = 560;

const EMPTY: State = {};

export function mountStory(root: HTMLElement, steps: Step[], opts: StoryOptions): Story {
  const { world, hero, slot } = opts;
  const chapters = Array.from(root.querySelectorAll<HTMLElement>('[data-chapter]')).slice(0, steps.length);
  root.classList.remove('flat');

  // --- Measuring (once, and again when the layout changes: never per frame) -----------------------------------
  let boxes: ChapterBox[] = [];
  let slotBox: Box = { x: 0, y: 0, w: 0, h: 0 };
  let topH = 60;
  let vw = 1;
  let vh = 1;

  function measure(): void {
    const scrollY = window.scrollY;
    boxes = chapters.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top + scrollY, height: r.height };
    });
    const s = slot.getBoundingClientRect();
    slotBox = { x: s.left, y: s.top + scrollY, w: s.width, h: s.height };
    topH = parseFloat(getComputedStyle(root).getPropertyValue('--top-h')) || 60;
    vw = document.documentElement.clientWidth;
    vh = window.innerHeight;
  }
  measure();

  // --- The hero's build-up: the one thing that runs on a clock ---------------------------------------------------
  const heroCount = Object.keys(hero.state.parts ?? {}).length;
  const buildMs = Math.max(0, heroCount - 1) * BUILD_GAP_MS;
  const introMs = buildMs + RISE_MS;
  const introStagger = buildMs / introMs;
  let intro = 0;

  // --- Every frame --------------------------------------------------------------------------------------------
  let lastChapter = -2;
  let lastParts = '';
  let frames = 0;
  const words: number[] = chapters.map(() => -1);
  const reading: boolean[] = chapters.map(() => false);

  const cameraOf = (step: Step, phone: boolean): Camera =>
    phone ? mergeCamera(step.camera, step.cameraPhone) : step.camera;

  function heroPlacement(scrollY: number): Placement {
    const stage: Box = { x: 0, y: topH, w: vw, h: Math.max(1, vh - topH) };
    if (slotBox.w < 1) return asidePlacement(opts.phone());
    return slotPlacement({ x: slotBox.x, y: slotBox.y - scrollY, w: slotBox.w, h: slotBox.h }, stage);
  }

  function frame(dt: number): void {
    const scrollY = window.scrollY;
    const phone = opts.phone();
    const phases: Phase[] = boxes.map((box) => phaseOf(box, scrollY, vh, topH));
    const current = currentChapter(phases);

    if (current !== lastChapter) {
      lastChapter = current;
      opts.onChapter?.(current);
    }

    let from: State;
    let to: State;
    let mix: number;
    let stagger: number | undefined;
    let camera: Camera;
    let placement: Placement;

    if (current === -1) {
      // The hero. The build-up runs once; scrolling away finishes it at once.
      if (intro < 1 && scrollY < 8) intro = Math.min(1, intro + dt / introMs);
      else intro = 1;
      from = EMPTY;
      to = hero.state;
      mix = intro;
      stagger = introStagger;
      camera = cameraOf(hero, phone);
      placement = heroPlacement(scrollY);
    } else {
      intro = 1;
      const step = steps[current];
      const previous = current === 0 ? hero : steps[current - 1];
      const phase = phases[current];
      const prevKeys =
        previous.beats && previous.beats.length > 0 ? previous.beats[previous.beats.length - 1] : previous.state;
      from = prevKeys;
      to = step.state;
      mix = phase.play;
      camera = lerpCamera(cameraOf(previous, phone), cameraOf(step, phone), easeInOut(phase.play));
      const before = current === 0 ? heroPlacement(scrollY) : { ...asidePlacement(phone) };
      placement = lerpPlacement(before, CENTRE, easeInOut(phase.play));
      if (phase.read > 0) placement = lerpPlacement(CENTRE, asidePlacement(phone), easeInOut(phase.read));

      // The chapter's own story (chapter four): its beats play while the reader stays on it.
      if (phase.play >= 1 && step.beats && step.beats.length > 0) {
        const keys = [step.state, ...step.beats];
        const seg = segmentAt(keys.length, phase.dwell);
        from = keys[seg.index];
        to = keys[seg.index + 1];
        mix = seg.t;
      }
    }

    world.setState(to, { from, mix, stagger });
    world.setCamera(camera, phone);
    world.setPlacement(placement);

    // The words: they rise in once the chapter is pinned and fade as it leaves.
    chapters.forEach((el, i) => {
      const p = phases[i];
      const amount = easeInOut(p.read) * (1 - easeInOut(p.exit));
      const rounded = Math.round(amount * 200) / 200;
      if (rounded !== words[i]) {
        words[i] = rounded;
        el.style.setProperty('--words', String(rounded));
      }
      const isReading = rounded > 0.6;
      if (isReading !== reading[i]) {
        reading[i] = isReading;
        el.classList.toggle('is-reading', isReading);
      }
    });

    if (opts.onParts && ++frames % 6 === 0) {
      const ids = world.visibleParts();
      const key = ids.join(',');
      if (key !== lastParts) {
        lastParts = key;
        opts.onParts(ids);
      }
    }
  }

  const stopFrames = world.onFrame(frame);
  const observer = new ResizeObserver(measure);
  observer.observe(root);
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  void document.fonts?.ready.then(measure);

  return {
    refresh: measure,
    chapter: () => lastChapter,
    dispose() {
      stopFrames();
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('load', measure);
      chapters.forEach((el) => {
        el.style.removeProperty('--words');
        el.classList.remove('is-reading');
      });
      root.classList.add('flat');
    },
  };
}
