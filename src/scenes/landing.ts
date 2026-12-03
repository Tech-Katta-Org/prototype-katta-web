// The landing page's world, as data: where each part stands, what the four scroll chapters show, and what each
// part says when tapped. No three.js here (see types.ts). The layout, left to right along the path code takes:
//
//   Your machine: laptop, terminal, a pipe of three stages, a small folder tree
//   History:      commits on main, a feature branch and a merge
//   Ship it:      an SSH path from the laptop to a server running the app
//   Grow it:      CDN, load balancer, three servers, cache, database, queue, workers (coming soon)
import type { Camera, Kind, Part, Path, Scene, State, Status, Step } from './types';

export const COURSE_SLUG = 'foundations';

const parts: Record<string, Part> = {
  // Your machine
  laptop: { kind: 'laptop', x: 0, z: 0, name: 'Laptop', label: 'laptop' },
  terminal: { kind: 'terminal', x: 3.4, z: 0, name: 'Terminal', label: 'terminal' },
  cat: { kind: 'process', x: 1.9, z: -3.6, name: 'cat', label: 'cat' },
  grep: { kind: 'process', x: 3.9, z: -3.6, name: 'grep', label: 'grep' },
  wc: { kind: 'process', x: 5.9, z: -3.6, name: 'wc', label: 'wc' },
  folder: { kind: 'folder', x: 7.2, z: 0.2, name: 'Folder', label: '~/app' },
  f1: { kind: 'file', x: 9.6, z: -1.7, name: 'app.log', label: 'app.log' },
  f2: { kind: 'file', x: 9.6, z: 0.1, name: 'app.conf', label: 'app.conf' },
  f3: { kind: 'file', x: 9.6, z: 1.9, name: 'run.sh', label: 'run.sh' },
  // History
  c1: { kind: 'commit', x: 13.5, z: -1.2, name: 'Commit c1' },
  c2: { kind: 'commit', x: 16, z: -1.2, name: 'Commit c2' },
  c3: { kind: 'commit', x: 18.5, z: -1.2, name: 'Commit c3' },
  c4: { kind: 'commit', x: 17.2, z: -3.9, name: 'Commit c4 (feature)' },
  m: { kind: 'commit', x: 21, z: -1.2, name: 'Merge commit' },
  // Ship it
  server: { kind: 'server', x: 16.5, z: 6.5, name: 'Server', label: 'server' },
  app: { kind: 'process', x: 20, z: 6.5, name: 'App process', label: 'app' },
  // Grow it
  cdn: { kind: 'cdn', x: 25, z: 3.2, name: 'CDN', label: 'cdn' },
  lb: { kind: 'lb', x: 28, z: 3.2, name: 'Load balancer', label: 'load balancer' },
  web1: { kind: 'server', x: 31.5, z: -0.4, name: 'App server 1', label: 'server 1' },
  web2: { kind: 'server', x: 31.5, z: 3.2, name: 'App server 2', label: 'server 2' },
  web3: { kind: 'server', x: 31.5, z: 6.8, name: 'App server 3', label: 'server 3' },
  cache: { kind: 'cache', x: 35.5, z: -0.4, name: 'Cache', label: 'cache' },
  db: { kind: 'db', x: 35.5, z: 3.2, name: 'Database', label: 'database' },
  queue: { kind: 'queue', x: 36, z: 6.8, name: 'Queue', label: 'queue' },
  worker: { kind: 'worker', x: 40, z: 6.8, name: 'Workers', label: 'workers' },
};

const paths: Record<string, Path> = {
  'laptop-terminal': ['laptop', 'terminal'],
  'terminal-cat': ['terminal', 'cat'],
  'cat-grep': ['cat', 'grep'],
  'grep-wc': ['grep', 'wc'],
  'folder-f1': ['folder', 'f1'],
  'folder-f2': ['folder', 'f2'],
  'folder-f3': ['folder', 'f3'],
  'c1-c2': ['c1', 'c2'],
  'c2-c3': ['c2', 'c3'],
  'c3-m': ['c3', 'm'],
  'c2-c4': ['c2', 'c4'],
  'c4-m': ['c4', 'm'],
  ssh: ['laptop', 'server', 'lb'],
  push: ['m', 'server'],
  'server-app': ['server', 'app'],
  'cdn-lb': ['cdn', 'lb'],
  'lb-web1': ['lb', 'web1'],
  'lb-web2': ['lb', 'web2'],
  'lb-web3': ['lb', 'web3'],
  'web1-cache': ['web1', 'cache'],
  'web2-db': ['web2', 'db'],
  'web3-queue': ['web3', 'queue'],
  'queue-worker': ['queue', 'worker'],
  'worker-db': ['worker', 'db'],
};

export const SCENE: Scene = { parts, paths };

/** The four stretches of the world. Each is a course (the last one is coming soon). Parts are listed in path order. */
export const STRETCHES = [
  {
    id: 'machine',
    name: 'Your machine',
    parts: ['laptop', 'terminal', 'cat', 'grep', 'wc', 'folder', 'f1', 'f2', 'f3'],
  },
  { id: 'history', name: 'History', parts: ['c1', 'c2', 'c3', 'c4', 'm'] },
  { id: 'ship', name: 'Ship it', parts: ['server', 'app'] },
  {
    id: 'grow',
    name: 'Grow it',
    parts: ['cdn', 'lb', 'web1', 'web2', 'web3', 'cache', 'db', 'queue', 'worker'],
  },
] as const;

export type StretchId = (typeof STRETCHES)[number]['id'];

/** The stretches that draw each course's still picture. A course that is not listed here draws the first one. */
export const COURSE_STRETCHES: Record<string, StretchId[]> = { [COURSE_SLUG]: ['machine', 'history', 'ship'] };
export const SOON_STRETCHES: StretchId[] = ['grow'];

/** The token (a CSS custom property in global.css) that colours each kind of part. One pastel per role. */
export const KIND_TOKEN: Record<Kind, string> = {
  laptop: '--part-client',
  terminal: '--part-client',
  process: '--part-server',
  server: '--part-server',
  lb: '--part-lb',
  cache: '--part-cache',
  db: '--part-db',
  file: '--part-db',
  folder: '--part-db',
  commit: '--part-db',
  queue: '--part-queue',
  worker: '--part-worker',
  cdn: '--part-edge',
};

/** Width and depth of each kind on the floor, in world units. Tests keep parts from overlapping. */
export const FOOTPRINT: Record<Kind, [w: number, d: number]> = {
  laptop: [2.2, 1.7],
  terminal: [2.2, 1.7],
  folder: [2, 1.6],
  file: [1.3, 1.6],
  process: [1.4, 1.2],
  commit: [1.2, 1.2],
  server: [1.6, 1.6],
  lb: [1.7, 1.7],
  cache: [1.7, 1.7],
  db: [1.7, 1.7],
  queue: [3, 1.1],
  worker: [1.7, 1.7],
  cdn: [1.5, 1.5],
};

/** The floor box around some parts, with a margin. */
export function boxAround(
  scene: Scene,
  ids: readonly string[],
  margin = 1,
): { x0: number; x1: number; z0: number; z1: number } {
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const id of ids) {
    const part = scene.parts[id];
    if (!part) continue;
    const [w, d] = FOOTPRINT[part.kind];
    x0 = Math.min(x0, part.x - w / 2 - margin);
    x1 = Math.max(x1, part.x + w / 2 + margin);
    z0 = Math.min(z0, part.z - d / 2 - margin);
    z1 = Math.max(z1, part.z + d / 2 + margin);
  }
  return { x0, x1, z0, z1 };
}

// ---------------------------------------------------------------------------------------------------------------
// The steps: the hero and the four chapters. Each state is complete (what is not listed is hidden).

const stretchParts = (i: number): string[] => [...STRETCHES[i].parts];
const [MACHINE, HISTORY, GROW] = [stretchParts(0), stretchParts(1), stretchParts(3)];

function record<T>(ids: readonly string[], value: T): Record<string, T> {
  const out: Record<string, T> = {};
  for (const id of ids) out[id] = value;
  return out;
}

const PIPE = ['terminal-cat', 'cat-grep', 'grep-wc'];
const TREE = ['folder-f1', 'folder-f2', 'folder-f3'];
const GROW_PATHS = Object.keys(paths).filter((id) => GROW.includes(paths[id][0]));

const camera = (x: number, z: number, distance: number, azimuth: number, elevation: number): Camera => ({
  target: [x, z],
  distance,
  azimuth,
  elevation,
});

// A phone is about 0.5 wide for every 1 tall, so the same view needs the camera about 3.3 times further away.
function step(cam: Camera, state: State, beats?: State[]): Step {
  return {
    scene: SCENE,
    state,
    beats,
    camera: cam,
    cameraPhone: { distance: Math.round(cam.distance * 3.3), elevation: Math.min(80, cam.elevation + 8) },
  };
}

/** The hero: the machine builds itself, part by part, then idles with requests running through the pipe. */
const heroState: State = {
  parts: record<Status>(MACHINE, 'idle'),
  paths: { ...record(PIPE, 'on'), ...record(TREE, 'off'), 'laptop-terminal': 'off' },
  flow: 1.6,
};

const machineState: State = {
  ...heroState,
  tags: { terminal: '$ cat app.log | grep ERROR | wc -l' },
  flow: 2.4,
};

const historyState: State = {
  parts: { ...record<Status>(MACHINE, 'idle'), ...record<Status>(HISTORY, 'idle') },
  paths: { ...record(TREE, 'off'), 'c1-c2': 'off', 'c2-c3': 'off', 'c2-c4': 'on', 'c3-m': 'on', 'c4-m': 'on' },
  tags: { c4: 'feature', m: 'main · HEAD' },
  flow: 1.4,
};

const shipState: State = {
  parts: { ...historyState.parts, server: 'idle', app: 'ok' },
  paths: { ...record(TREE, 'off'), ssh: 'on', push: 'off', 'server-app': 'on' },
  tags: { server: 'systemctl status app · active' },
  flow: 1.8,
};

const growState: State = {
  parts: { ...shipState.parts, ...record<Status>(GROW, 'idle') },
  paths: { ...record(GROW_PATHS, 'on'), ssh: 'off', 'server-app': 'off' },
  flow: 3,
};

// The database turns amber (busy), then one server fails for a moment, then everything is healthy.
const growBeats: State[] = [
  { ...growState, parts: { ...growState.parts, db: 'busy' }, tags: { db: 'database busy' } },
  {
    ...growState,
    parts: { ...growState.parts, web3: 'fail' },
    paths: { ...growState.paths, 'lb-web3': 'fail' },
    tags: { web3: 'server 3 failing' },
  },
  { ...growState, parts: { ...growState.parts, ...record<Status>(GROW, 'ok') }, tags: { lb: 'all servers healthy' } },
];

export const HERO_STEP: Step = step(camera(4.8, -1, 22, -28, 34), heroState);

/** The four chapters' steps, in the order of CHAPTERS. */
export const STEPS: Step[] = [
  step(camera(4.4, -0.8, 19, -28, 34), machineState),
  step(camera(17.3, -2.2, 15, 18, 30), historyState),
  step(camera(9.5, 1.8, 38, -30, 55), shipState),
  step(camera(20, 1.8, 60, -28, 40), growState, growBeats),
];

// ---------------------------------------------------------------------------------------------------------------
// The words of the page.

export interface Chapter {
  id: StretchId;
  /** "01 / 04" */
  counter: string;
  /** The stretch's name, next to the counter. */
  stretch: string;
  title: string;
  words: string;
  /** The parts in view, each named with its colour dot. */
  inView: { kind: Kind; label: string }[];
  /** Lesson slugs of the course `foundations`, in reading order. Empty when the course is not written yet. */
  lessons: string[];
  soon: boolean;
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'machine',
    counter: '01 / 04',
    stretch: 'Your machine',
    title: 'It starts with a command.',
    words: 'What the shell does with what you type, where files live, and how small programs pipe into each other.',
    inView: [
      { kind: 'terminal', label: 'terminal' },
      { kind: 'folder', label: 'folder tree' },
      { kind: 'process', label: 'pipe stages' },
    ],
    lessons: ['the-shell', 'the-file-system', 'pipes-and-redirection'],
    soon: false,
  },
  {
    id: 'history',
    counter: '02 / 04',
    stretch: 'History',
    title: 'Every change, kept.',
    words: 'How Git stores snapshots, why branches are cheap, and how to undo almost anything.',
    inView: [{ kind: 'commit', label: 'commits' }],
    lessons: ['how-git-thinks', 'branches-and-merging', 'undoing-things'],
    soon: false,
  },
  {
    id: 'ship',
    counter: '03 / 04',
    stretch: 'Ship it',
    title: 'From your laptop to a server.',
    words: 'SSH in, pull your code, run it as a service and read its logs.',
    inView: [
      { kind: 'laptop', label: 'laptop' },
      { kind: 'server', label: 'server' },
      { kind: 'process', label: 'app process' },
    ],
    lessons: ['networking-from-the-shell', 'services-and-logs', 'capstone-deploy-over-ssh'],
    soon: false,
  },
  {
    id: 'grow',
    counter: '04 / 04',
    stretch: 'Grow it',
    title: 'Then the traffic comes.',
    words: 'System design: what you add when one server is not enough, and what breaks first.',
    inView: [
      { kind: 'cdn', label: 'CDN' },
      { kind: 'lb', label: 'load balancer' },
      { kind: 'server', label: 'app servers' },
      { kind: 'cache', label: 'cache' },
      { kind: 'db', label: 'database' },
      { kind: 'queue', label: 'queue' },
      { kind: 'worker', label: 'workers' },
    ],
    lessons: [],
    soon: true,
  },
];

/** "For every level": one line and two real lessons each. */
export const LEVELS = [
  { label: 'New to it', line: 'Start with the shell and Git.', lessons: ['the-shell', 'everyday-git'] },
  { label: 'Working engineer', line: 'Run things on real servers.', lessons: ['processes', 'services-and-logs'] },
  {
    label: 'Going deeper',
    line: 'Inside Git, and soon system design.',
    lessons: ['inside-dot-git', 'rebase-and-interactive-rebase'],
  },
] as const;

// ---------------------------------------------------------------------------------------------------------------
// What a part says when tapped: one sentence and the lesson that teaches it.

export interface PartInfo {
  text: string;
  /** The lesson in COURSE_SLUG that teaches the part; null while its course is coming soon. */
  lesson: { slug: string; title: string } | null;
  /** Replaces the part's own name in the card. */
  title?: string;
}

export const PART_INFO: Record<Kind, PartInfo> = {
  laptop: {
    text: 'Where you write code and run commands, and where a deploy starts.',
    lesson: { slug: 'the-shell', title: 'The shell' },
  },
  terminal: {
    text: 'Takes what you type and hands it to the shell, which runs it and prints the answer.',
    lesson: { slug: 'the-shell', title: 'The shell' },
  },
  folder: {
    text: 'Holds files and other folders. Every folder lives in one tree that starts at /.',
    lesson: { slug: 'the-file-system', title: 'The file system' },
  },
  file: {
    text: 'Text, a program or a log. Commands read files and write to them.',
    lesson: { slug: 'working-with-files', title: 'Working with files' },
  },
  process: {
    text: 'A running program. A pipe sends one process’s output straight into the next one’s input.',
    lesson: { slug: 'pipes-and-redirection', title: 'Pipes and redirection' },
  },
  commit: {
    text: 'A snapshot of your project, with a message and a link to the commit before it.',
    lesson: { slug: 'how-git-thinks', title: 'How Git thinks' },
  },
  server: {
    text: 'A computer that runs your app and answers requests, all day and night. You reach it over SSH.',
    lesson: { slug: 'networking-from-the-shell', title: 'Networking from the shell' },
  },
  lb: { text: 'Spreads requests across several servers, so no single one takes them all.', lesson: null },
  cache: { text: 'Keeps answers that were costly to make, so the next request is quick.', lesson: null },
  db: { text: 'Keeps data for good, so it survives a restart and can be asked questions.', lesson: null },
  queue: { text: 'Holds messages until a worker is free, so a spike waits instead of failing.', lesson: null },
  worker: { text: 'Take messages off the queue and do the slow jobs in the background.', lesson: null },
  cdn: { text: 'Keeps copies of your files near readers, so they travel a shorter way.', lesson: null },
};

/** A few parts say something other than their kind does. */
const PART_OVERRIDES: Record<string, Partial<PartInfo>> = {
  app: {
    title: 'App process',
    text: 'Your program, kept running by the system. Its output goes to the journal, where you read it.',
    lesson: { slug: 'services-and-logs', title: 'Services and logs' },
  },
  m: {
    text: 'Joins two lines of work into one. It has two parents.',
    lesson: { slug: 'branches-and-merging', title: 'Branches and merging' },
  },
};

/** What the card for a part shows. */
export function infoFor(scene: Scene, id: string): (PartInfo & { title: string }) | null {
  const part = scene.parts[id];
  if (!part) return null;
  const info = { ...PART_INFO[part.kind], ...PART_OVERRIDES[id] };
  return { ...info, title: info.title ?? part.name };
}

/** Every lesson slug the page links to, in the words, in the levels and in the cards. They must all be in the course. */
export function allLessonSlugs(): string[] {
  const slugs = new Set<string>();
  for (const c of CHAPTERS) c.lessons.forEach((slug) => slugs.add(slug));
  for (const l of LEVELS) l.lessons.forEach((slug) => slugs.add(slug));
  for (const info of [...Object.values(PART_INFO), ...Object.values(PART_OVERRIDES)]) {
    if (info.lesson) slugs.add(info.lesson.slug);
  }
  return [...slugs];
}
