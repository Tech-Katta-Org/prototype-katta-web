import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  allLessonSlugs,
  boxAround,
  CHAPTERS,
  COURSE_SLUG,
  FOOTPRINT,
  HERO_STEP,
  infoFor,
  KIND_TOKEN,
  LEVELS,
  PART_INFO,
  SCENE,
  STEPS,
  STRETCHES,
} from '../src/scenes/landing';
import type { Kind, State, Status, Step } from '../src/scenes/types';

// The lessons of the course `foundations`, as the live API lists them (the spec, docs/landing.md §2.3).
const REAL_SLUGS = [
  'the-shell',
  'the-file-system',
  'working-with-files',
  'reading-and-finding',
  'pipes-and-redirection',
  'text-processing-for-logs',
  'users-and-permissions',
  'processes',
  'services-and-logs',
  'networking-from-the-shell',
  'disks-packages-and-archives',
  'shell-scripting',
  'how-git-thinks',
  'everyday-git',
  'branches-and-merging',
  'resolving-merge-conflicts',
  'remotes',
  'rebase-and-interactive-rebase',
  'undoing-things',
  'stash-cherry-pick-and-tags',
  'team-workflow',
  'inside-dot-git',
  'capstone-deploy-over-ssh',
];

const STATUSES: Status[] = ['idle', 'ok', 'busy', 'fail', 'dim', 'hidden'];
const KINDS = Object.keys(FOOTPRINT) as Kind[];
const partIds = Object.keys(SCENE.parts);
const allSteps: Step[] = [HERO_STEP, ...STEPS];

describe('the landing scene', () => {
  it('has only known kinds, each with a colour token and a footprint', () => {
    for (const [id, part] of Object.entries(SCENE.parts)) {
      expect(KINDS, id).toContain(part.kind);
      expect(KIND_TOKEN[part.kind], id).toMatch(/^--part-[a-z]+$/);
      expect(part.name.length, id).toBeGreaterThan(0);
      expect(Number.isFinite(part.x) && Number.isFinite(part.z), id).toBe(true);
    }
  });

  it('colours every kind with a --part-* token that global.css defines in both themes', () => {
    const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
    const dark = css.slice(css.indexOf(':root {'), css.indexOf(":root[data-theme='light']"));
    const light = css.slice(css.indexOf(":root[data-theme='light']"), css.indexOf('*,'));
    for (const kind of KINDS) {
      const token = KIND_TOKEN[kind];
      expect(dark, token).toContain(`${token}:`);
      expect(light, token).toContain(`${token}:`);
    }
    for (const token of ['--signal', '--ok', '--warn', '--beacon', '--bg', '--surface', '--fg', '--line']) {
      expect(dark, token).toContain(`${token}:`);
    }
  });

  it('draws every path between two parts that exist', () => {
    for (const [id, [from, to, marker]] of Object.entries(SCENE.paths)) {
      expect(partIds, `${id} from`).toContain(from);
      expect(partIds, `${id} to`).toContain(to);
      expect(from, id).not.toBe(to);
      if (marker) expect(KINDS, `${id} marker`).toContain(marker);
    }
  });

  it('keeps every part on the floor without touching another part', () => {
    for (let i = 0; i < partIds.length; i++) {
      for (let j = i + 1; j < partIds.length; j++) {
        const a = SCENE.parts[partIds[i]];
        const b = SCENE.parts[partIds[j]];
        const [aw, ad] = FOOTPRINT[a.kind];
        const [bw, bd] = FOOTPRINT[b.kind];
        const apartX = Math.abs(a.x - b.x) - (aw + bw) / 2;
        const apartZ = Math.abs(a.z - b.z) - (ad + bd) / 2;
        expect(Math.max(apartX, apartZ), `${partIds[i]} and ${partIds[j]}`).toBeGreaterThanOrEqual(0.15);
      }
    }
  });

  it('puts every part in exactly one stretch, in order', () => {
    const listed = STRETCHES.flatMap((s) => [...s.parts]);
    expect([...listed].sort()).toEqual([...partIds].sort());
    expect(listed).toEqual(partIds);
    for (const s of STRETCHES) {
      const box = boxAround(SCENE, s.parts, 1);
      expect(box.x1).toBeGreaterThan(box.x0);
      expect(box.z1).toBeGreaterThan(box.z0);
    }
  });

  it('keeps the four stretches apart, left to right', () => {
    const boxes = STRETCHES.map((s) => boxAround(SCENE, s.parts, 0));
    // History and Ship it share an x range (one is above the other); Your machine and Grow it bracket the rest.
    expect(boxes[0].x1).toBeLessThan(boxes[1].x0);
    expect(boxes[1].x1).toBeLessThan(boxes[3].x0);
    expect(boxes[2].x1).toBeLessThan(boxes[3].x0);
    expect(boxes[1].z1).toBeLessThan(boxes[2].z0);
  });
});

describe('the steps', () => {
  const checkState = (state: State, name: string) => {
    for (const [id, status] of Object.entries(state.parts ?? {})) {
      expect(partIds, `${name}: part ${id}`).toContain(id);
      expect(STATUSES, `${name}: status of ${id}`).toContain(status);
    }
    for (const [id, status] of Object.entries(state.paths ?? {})) {
      expect(Object.keys(SCENE.paths), `${name}: path ${id}`).toContain(id);
      expect(['on', 'off', 'fail'], `${name}: path ${id}`).toContain(status);
    }
    for (const [id, text] of Object.entries(state.tags ?? {})) {
      expect(partIds, `${name}: tag ${id}`).toContain(id);
      expect(text.length, `${name}: tag ${id}`).toBeGreaterThan(0);
      // A tag is a short pill.
      expect(text.length, `${name}: tag ${id}`).toBeLessThanOrEqual(40);
    }
    expect(state.flow ?? 0, name).toBeGreaterThanOrEqual(0);
  };

  it('has the hero and one step for each of the four chapters, all on the same scene', () => {
    expect(STEPS).toHaveLength(4);
    expect(CHAPTERS).toHaveLength(4);
    for (const s of allSteps) expect(s.scene).toBe(SCENE);
  });

  it('refers only to parts and paths that exist, with known statuses', () => {
    allSteps.forEach((s, i) => {
      checkState(s.state, `step ${i}`);
      (s.beats ?? []).forEach((b, j) => checkState(b, `step ${i} beat ${j}`));
    });
  });

  it('only ever adds to the world: each step shows every part the one before showed', () => {
    const visible = (s: State) =>
      Object.entries(s.parts ?? {})
        .filter(([, status]) => status !== 'hidden')
        .map(([id]) => id);
    for (let i = 1; i < allSteps.length; i++) {
      const before = visible(allSteps[i - 1].state);
      const now = visible(allSteps[i].state);
      for (const id of before) expect(now, `step ${i} keeps ${id}`).toContain(id);
      expect(now.length, `step ${i} adds parts`).toBeGreaterThanOrEqual(before.length);
      // The hero and the first chapter show the same parts; every later chapter adds some.
      if (i > 1) expect(now.length, `step ${i} adds parts`).toBeGreaterThan(before.length);
    }
  });

  it('builds the hero from the machine only, and the last chapter shows everything', () => {
    const hero = Object.keys(HERO_STEP.state.parts ?? {});
    expect(hero).toEqual([...STRETCHES[0].parts]);
    expect(Object.keys(STEPS[3].state.parts ?? {}).sort()).toEqual([...partIds].sort());
  });

  it('tells the story of chapter four in beats: busy database, a failing server, then healthy', () => {
    const beats = STEPS[3].beats ?? [];
    expect(beats).toHaveLength(3);
    expect(beats[0].parts?.db).toBe('busy');
    expect(beats[1].parts?.web3).toBe('fail');
    expect(beats[1].paths?.['lb-web3']).toBe('fail');
    expect(beats[2].parts?.web3).toBe('ok');
    for (const s of STEPS.slice(0, 3)) expect(s.beats).toBeUndefined();
  });

  it('has sane cameras, and a farther one for phones', () => {
    for (const s of allSteps) {
      expect(s.camera.distance).toBeGreaterThan(0);
      expect(s.camera.elevation).toBeGreaterThan(0);
      expect(s.camera.elevation).toBeLessThan(90);
      expect(s.cameraPhone?.distance ?? 0).toBeGreaterThan(s.camera.distance);
      expect(s.cameraPhone?.elevation ?? 0).toBeLessThanOrEqual(80);
    }
  });
});

describe('the words', () => {
  it('links every chapter only to lessons that really exist in the course', () => {
    for (const c of CHAPTERS) {
      for (const slug of c.lessons) expect(REAL_SLUGS, `${c.id}: ${slug}`).toContain(slug);
      expect(new Set(c.lessons).size, c.id).toBe(c.lessons.length);
    }
  });

  it('gives chapters one to three their three lessons, and the coming-soon chapter none', () => {
    expect(CHAPTERS.map((c) => c.lessons.length)).toEqual([3, 3, 3, 0]);
    expect(CHAPTERS.map((c) => c.soon)).toEqual([false, false, false, true]);
    expect(CHAPTERS.map((c) => c.counter)).toEqual(['01 / 04', '02 / 04', '03 / 04', '04 / 04']);
    expect(CHAPTERS.map((c) => c.id)).toEqual(STRETCHES.map((s) => s.id));
  });

  it('has the chapter titles and the real lesson slugs the spec lists', () => {
    expect(CHAPTERS.map((c) => c.title)).toEqual([
      'It starts with a command.',
      'Every change, kept.',
      'From your laptop to a server.',
      'Then the traffic comes.',
    ]);
    expect(CHAPTERS[0].lessons).toEqual(['the-shell', 'the-file-system', 'pipes-and-redirection']);
    expect(CHAPTERS[1].lessons).toEqual(['how-git-thinks', 'branches-and-merging', 'undoing-things']);
    expect(CHAPTERS[2].lessons).toEqual(['networking-from-the-shell', 'services-and-logs', 'capstone-deploy-over-ssh']);
  });

  it('names every part in view with a known kind', () => {
    for (const c of CHAPTERS) {
      expect(c.inView.length, c.id).toBeGreaterThan(0);
      for (const v of c.inView) expect(KINDS, `${c.id}: ${v.label}`).toContain(v.kind);
    }
  });

  it('links the levels to real lessons, two each', () => {
    expect(LEVELS).toHaveLength(3);
    for (const level of LEVELS) {
      expect(level.lessons).toHaveLength(2);
      for (const slug of level.lessons) expect(REAL_SLUGS, `${level.label}: ${slug}`).toContain(slug);
    }
  });
});

describe('what a tapped part says', () => {
  it('has a sentence for every kind, and real lessons where the course is written', () => {
    expect(Object.keys(PART_INFO).sort()).toEqual([...KINDS].sort());
    for (const kind of KINDS) {
      const info = PART_INFO[kind];
      expect(info.text.length, kind).toBeGreaterThan(10);
      if (info.lesson) expect(REAL_SLUGS, kind).toContain(info.lesson.slug);
    }
  });

  it('is complete for every part: a title, a sentence, and a real lesson or none', () => {
    for (const id of partIds) {
      const info = infoFor(SCENE, id);
      expect(info, id).not.toBeNull();
      expect(info?.title.length, id).toBeGreaterThan(0);
      expect(info?.text.length, id).toBeGreaterThan(10);
      if (info?.lesson) expect(REAL_SLUGS, id).toContain(info.lesson.slug);
    }
    expect(infoFor(SCENE, 'nope')).toBeNull();
  });

  it('sends the system design parts to nothing yet, and the machine and Git parts to lessons', () => {
    for (const id of ['cdn', 'lb', 'cache', 'db', 'queue', 'worker']) {
      expect(infoFor(SCENE, id)?.lesson, id).toBeNull();
    }
    for (const id of ['laptop', 'terminal', 'folder', 'f1', 'cat', 'c1', 'm', 'server', 'app']) {
      expect(infoFor(SCENE, id)?.lesson, id).not.toBeNull();
    }
    expect(infoFor(SCENE, 'app')?.title).toBe('App process');
  });

  it('links only real lessons from anywhere on the page', () => {
    const slugs = allLessonSlugs();
    expect(slugs.length).toBeGreaterThan(10);
    for (const slug of slugs) expect(REAL_SLUGS, slug).toContain(slug);
  });

  it('uses the course slug the spec names', () => {
    expect(COURSE_SLUG).toBe('foundations');
  });
});
