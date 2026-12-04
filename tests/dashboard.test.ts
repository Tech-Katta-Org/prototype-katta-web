import { describe, expect, it } from 'vitest';
import {
  wholePercent,
  dayLabel,
  dayNumber,
  streakDays,
  summarize,
  type DashLesson,
  type Progress,
} from '../src/lib/dashboard';

const DAY = 24 * 60 * 60 * 1000;
// 2026-12-04 12:00 in India (UTC+05:30): Date#getTimezoneOffset gives -330 there.
const IST = -330;
const now = Date.UTC(2026, 11, 4, 6, 30);

const lesson = (slug: string, minutes = 5): DashLesson => ({ course: 'foundations', slug, title: slug, minutes });
const lessons = [lesson('a', 5), lesson('b', 4), lesson('c', 6)];

describe('dayNumber', () => {
  it('uses the reader’s time zone', () => {
    // 2026-12-04 20:00 UTC is already 5 December in India.
    const late = Date.UTC(2026, 11, 4, 20, 0);
    expect(dayNumber(late, IST)).toBe(dayNumber(now, IST) + 1);
    expect(dayNumber(late, 0)).toBe(dayNumber(now, 0));
  });
});

describe('streakDays', () => {
  it('counts days in a row ending today', () => {
    expect(streakDays([now, now - DAY, now - 2 * DAY, now - 4 * DAY], now, IST)).toBe(3);
  });

  it('stays alive through the day after the last activity', () => {
    expect(streakDays([now - DAY, now - 2 * DAY], now, IST)).toBe(2);
  });

  it('is zero after a missed day, or with no activity', () => {
    expect(streakDays([now - 2 * DAY], now, IST)).toBe(0);
    expect(streakDays([], now, IST)).toBe(0);
  });

  it('counts several lessons on one day once', () => {
    expect(streakDays([now, now - 1000, now - 2000], now, IST)).toBe(1);
  });
});

describe('summarize', () => {
  it('starts at zero with lesson 1 next', () => {
    const s = summarize(lessons, {}, { now, offsetMinutes: IST });
    expect(s).toMatchObject({ total: 3, done: 0, percent: 0, minutesRead: 0, minutesLeft: 15, streak: 0, recent: [] });
    expect(s.next?.slug).toBe('a');
  });

  it('adds up finished lessons and orders recent activity newest first', () => {
    const progress: Progress = {
      foundations: {
        a: { status: 'completed', at: now - DAY },
        b: { status: 'started', at: now },
      },
    };
    const s = summarize(lessons, progress, { now, offsetMinutes: IST });
    expect(s).toMatchObject({ done: 1, percent: 33, minutesRead: 5, minutesLeft: 10, streak: 2 });
    expect(s.next?.slug).toBe('b');
    expect(s.recent.map((r) => r.lesson.slug)).toEqual(['b', 'a']);
  });

  it('continues the last lesson opened when it is not finished', () => {
    const progress: Progress = { foundations: { c: { status: 'started', at: now } } };
    const s = summarize(lessons, progress, { now, offsetMinutes: IST, last: { course: 'foundations', lesson: 'c' } });
    expect(s.next?.slug).toBe('c');
  });

  it('skips the last lesson opened once it is finished, and has no next lesson when all are done', () => {
    const partly: Progress = { foundations: { a: { status: 'completed', at: now } } };
    expect(
      summarize(lessons, partly, { now, offsetMinutes: IST, last: { course: 'foundations', lesson: 'a' } }).next?.slug,
    ).toBe('b');
    const all: Progress = {
      foundations: Object.fromEntries(lessons.map((l) => [l.slug, { status: 'completed' as const, at: now }])),
    };
    const s = summarize(lessons, all, { now, offsetMinutes: IST });
    expect(s.next).toBeUndefined();
    expect(s.percent).toBe(100);
  });

  it('gives the percent rounded down', () => {
    const lessons = ['a', 'b', 'c'].map((slug) => ({ course: 'f', slug, title: slug, minutes: 5 }));
    const done = { status: 'completed' as const, at: 0 };
    expect(summarize(lessons, { f: { a: done, b: done } }, { now: 0, offsetMinutes: 0 }).percent).toBe(66);
  });

  it('rounds the percent down, so it reads 100 only when everything is done and 1 once anything is', () => {
    expect(wholePercent(0, 3)).toBe(0);
    expect(wholePercent(2, 3)).toBe(66);
    expect(wholePercent(199, 200)).toBe(99);
    expect(wholePercent(1, 300)).toBe(1);
    expect(wholePercent(3, 3)).toBe(100);
    expect(wholePercent(0, 0)).toBe(0);
  });

  it('counts as begun with only a last lesson opened, and continues it', () => {
    const fresh = summarize(lessons, {}, { now, offsetMinutes: IST });
    expect(fresh.begun).toBe(false);
    const s = summarize(lessons, {}, { now, offsetMinutes: IST, last: { course: 'foundations', lesson: 'b' } });
    expect(s.begun).toBe(true);
    expect(s.next?.slug).toBe('b');
  });

  it('counts activity days and progress timestamps together', () => {
    // Opened on Monday and finished on Tuesday: progress keeps only Tuesday, the activity list keeps both.
    const progress: Progress = { foundations: { a: { status: 'completed', at: now } } };
    const withDays = summarize(lessons, progress, { now, offsetMinutes: IST, activity: [now - DAY, now] });
    expect(withDays.streak).toBe(2);
    expect(summarize(lessons, progress, { now, offsetMinutes: IST, activity: [] }).streak).toBe(1);
    // Progress from before the activity list existed still counts.
    const older: Progress = {
      foundations: { a: { status: 'started', at: now - 2 * DAY }, b: { status: 'started', at: now - DAY } },
    };
    expect(summarize(lessons, older, { now, offsetMinutes: IST, activity: [now] }).streak).toBe(3);
  });

  it('ignores progress for lessons the course no longer lists', () => {
    const progress: Progress = { foundations: { gone: { status: 'completed', at: now } } };
    expect(summarize(lessons, progress, { now, offsetMinutes: IST }).done).toBe(0);
  });
});

describe('dayLabel', () => {
  it('says Today, Yesterday or a short date', () => {
    expect(dayLabel(now, now, IST)).toBe('Today');
    expect(dayLabel(now - DAY, now, IST)).toBe('Yesterday');
    expect(dayLabel(now - 3 * DAY, now, IST)).toBe('1 Dec');
  });
});
