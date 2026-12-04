// Browser-side helpers. There is no sign-in for now: progress and the last lesson read are kept on this device only
// (localStorage). Public API endpoints (search, feedback) are called without credentials.

export const API: string = document.documentElement.dataset.api ?? 'https://api-v2.katta.cc';

export type ProgressStatus = 'started' | 'completed';

const SLUG = /^[a-z0-9-]+$/;

// Progress on this device: course → lesson → status and when it last changed.
const PROGRESS_KEY = 'tk-progress';
export interface ProgressEntry {
  status: ProgressStatus;
  /** When the status last changed, in milliseconds since 1970. */
  at: number;
}
export type ProgressStore = Record<string, Record<string, ProgressEntry>>;

function isEntry(v: unknown): v is ProgressEntry {
  const e = v as Partial<ProgressEntry> | null;
  return !!e && (e.status === 'started' || e.status === 'completed') && typeof e.at === 'number';
}

/** Everything this device has recorded, with anything malformed left out. */
export function allProgress(): ProgressStore {
  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}') as unknown;
    const out: ProgressStore = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const [course, lessons] of Object.entries(raw)) {
      if (!SLUG.test(course) || !lessons || typeof lessons !== 'object') continue;
      for (const [lesson, entry] of Object.entries(lessons as Record<string, unknown>)) {
        if (SLUG.test(lesson) && isEntry(entry)) (out[course] ??= {})[lesson] = entry;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function getProgress(course: string): Map<string, ProgressStatus> {
  const lessons = allProgress()[course] ?? {};
  return new Map(Object.entries(lessons).map(([lesson, e]) => [lesson, e.status]));
}

export function setProgress(course: string, lesson: string, status: ProgressStatus): boolean {
  if (!SLUG.test(course) || !SLUG.test(lesson)) return false;
  const store = allProgress();
  (store[course] ??= {})[lesson] = { status, at: Date.now() };
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

// The moments the reader opened or finished a lesson, at most one per day, for the dashboard's day streak. Progress
// keeps only the latest change per lesson, so it cannot say which days were active.
const ACTIVITY_KEY = 'tk-activity';
const ACTIVITY_MAX = 400;

export function activity(): number[] {
  try {
    const raw = JSON.parse(localStorage.getItem(ACTIVITY_KEY) ?? '[]') as unknown;
    return Array.isArray(raw) ? raw.filter((t): t is number => typeof t === 'number' && Number.isFinite(t)) : [];
  } catch {
    return [];
  }
}

/** Records today as an active day (once per local day). */
export function recordActivity(now = Date.now()) {
  const day = (t: number) => new Date(t).toDateString();
  const times = activity();
  if (times.length && day(times[times.length - 1]) === day(now)) return;
  try {
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify([...times, now].slice(-ACTIVITY_MAX)));
  } catch {
    // ignore
  }
}

// The last lesson this browser opened, for "Continue reading".
const LAST_KEY = 'tk-last-lesson';
export interface LastLesson {
  course: string;
  lesson: string;
  title: string;
}

export function rememberLastLesson(last: LastLesson) {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify(last));
  } catch {
    // ignore
  }
}

export function lastLesson(): LastLesson | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<LastLesson>;
    return typeof v.course === 'string' &&
      typeof v.lesson === 'string' &&
      typeof v.title === 'string' &&
      SLUG.test(v.course) &&
      SLUG.test(v.lesson)
      ? { course: v.course, lesson: v.lesson, title: v.title }
      : null;
  } catch {
    return null;
  }
}

/** Forgets every lesson finished or opened on this device. */
export function clearProgress() {
  try {
    localStorage.removeItem(PROGRESS_KEY);
    localStorage.removeItem(LAST_KEY);
    localStorage.removeItem(ACTIVITY_KEY);
  } catch {
    // ignore
  }
}
