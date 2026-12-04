// The dashboard's sums, from the progress kept on this device. Pure functions, so they are tested in Node and the
// browser script (scripts/dashboard.ts) only draws what they return.

export type Status = 'started' | 'completed';

export interface DashLesson {
  course: string;
  slug: string;
  title: string;
  minutes: number;
}

export interface Entry {
  status: Status;
  /** When the status last changed, in milliseconds since 1970. */
  at: number;
}

/** course → lesson → entry, as scripts/client.ts stores it. */
export type Progress = Record<string, Record<string, Entry>>;

export interface Activity {
  lesson: DashLesson;
  status: Status;
  at: number;
}

export interface Summary {
  total: number;
  done: number;
  /** Whole percent, 0 to 100, rounded down: 100 only when every lesson is done, and at least 1 once one is. */
  percent: number;
  minutesRead: number;
  minutesLeft: number;
  /** Days in a row, ending today or yesterday, with at least one lesson opened or finished. */
  streak: number;
  /** The lesson to read next: the last one opened if it is not finished, else the first one not finished. */
  next: DashLesson | undefined;
  /** Whether this device has opened or finished any of these lessons (progress, or the last lesson opened). */
  begun: boolean;
  /** Lessons opened or finished, most recent first. */
  recent: Activity[];
}

const DAY = 24 * 60 * 60 * 1000;

/** The day number of a moment in the reader's time zone (`offsetMinutes` as Date#getTimezoneOffset gives it). */
export function dayNumber(at: number, offsetMinutes: number): number {
  return Math.floor((at - offsetMinutes * 60 * 1000) / DAY);
}

export function streakDays(times: number[], now: number, offsetMinutes: number): number {
  const days = new Set(times.map((t) => dayNumber(t, offsetMinutes)));
  let day = dayNumber(now, offsetMinutes);
  if (!days.has(day)) day -= 1; // A streak is still alive until the end of the day after the last activity.
  let streak = 0;
  while (days.has(day)) {
    streak += 1;
    day -= 1;
  }
  return streak;
}

export function wholePercent(done: number, total: number): number {
  if (!total || !done) return 0;
  if (done >= total) return 100;
  return Math.max(1, Math.floor((done * 100) / total));
}

export function summarize(
  lessons: DashLesson[],
  progress: Progress,
  options: {
    now: number;
    offsetMinutes: number;
    last?: { course: string; lesson: string } | null;
    recent?: number;
    /** Moments the reader was active (scripts/client.ts keeps one per day), counted with the progress timestamps. */
    activity?: number[];
  },
): Summary {
  const entryOf = (l: DashLesson) => progress[l.course]?.[l.slug];
  const done = lessons.filter((l) => entryOf(l)?.status === 'completed');
  const minutesRead = done.reduce((sum, l) => sum + l.minutes, 0);
  const minutesTotal = lessons.reduce((sum, l) => sum + l.minutes, 0);

  const wanted = options.last;
  const last = wanted ? lessons.find((l) => l.course === wanted.course && l.slug === wanted.lesson) : undefined;
  const next =
    last && entryOf(last)?.status !== 'completed' ? last : lessons.find((l) => entryOf(l)?.status !== 'completed');

  const touched: Activity[] = [];
  for (const lesson of lessons) {
    const e = entryOf(lesson);
    if (e) touched.push({ lesson, status: e.status, at: e.at });
  }
  touched.sort((a, b) => b.at - a.at);

  return {
    total: lessons.length,
    done: done.length,
    percent: wholePercent(done.length, lessons.length),
    minutesRead,
    minutesLeft: minutesTotal - minutesRead,
    streak: streakDays([...(options.activity ?? []), ...touched.map((a) => a.at)], options.now, options.offsetMinutes),
    next,
    begun: touched.length > 0 || !!last,
    recent: touched.slice(0, options.recent ?? 5),
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Today", "Yesterday" or a short date such as "4 Dec", in the reader's time zone. */
export function dayLabel(at: number, now: number, offsetMinutes: number): string {
  const diff = dayNumber(now, offsetMinutes) - dayNumber(at, offsetMinutes);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  const local = new Date(at - offsetMinutes * 60 * 1000);
  return `${local.getUTCDate()} ${MONTHS[local.getUTCMonth()]}`;
}
