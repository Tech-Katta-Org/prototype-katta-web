// The dashboard, filled in from the progress kept on this device (scripts/client.ts). The page lists every live
// lesson; this marks each one done, started or next, fills the numbers and the "continue" card, lists recent
// activity, and clears progress on request. The sums are in lib/dashboard.ts.
import { dayLabel, summarize, type DashLesson } from '../lib/dashboard';
import { formatMinutes } from '../lib/api';
import { plural, shortTitle } from '../lib/text';
import { activity, allProgress, clearProgress, lastLesson } from './client';

const root = document.querySelector<HTMLElement>('[data-dash]');
if (root) {
  const rows = [...root.querySelectorAll<HTMLAnchorElement>('[data-dash-lesson]')];
  const lessons: DashLesson[] = rows.map((a) => ({
    course: a.dataset.course ?? '',
    slug: a.dataset.slug ?? '',
    title: a.dataset.title ?? '',
    minutes: Number(a.dataset.minutes) || 0,
  }));
  const rowOf = new Map(rows.map((a, i) => [lessons[i], a]));
  const progress = allProgress();
  const now = Date.now();
  const offsetMinutes = new Date().getTimezoneOffset();
  const options = { now, offsetMinutes, last: lastLesson(), recent: 5, activity: activity() };
  const all = summarize(lessons, progress, options);

  const set = (selector: string, text: string) => {
    const el = root.querySelector<HTMLElement>(selector);
    if (el) el.textContent = text;
  };

  // The numbers.
  set('[data-dash-done]', String(all.done));
  set('[data-dash-minutes]', String(all.minutesRead));
  set('[data-dash-streak]', String(all.streak));
  set('[data-dash-streak-label]', all.streak === 1 ? 'day streak' : 'days in a row');

  // Each lesson's state, for the eye (a class) and for screen readers (hidden text).
  for (const lesson of lessons) {
    const row = rowOf.get(lesson);
    const status = progress[lesson.course]?.[lesson.slug]?.status;
    if (!row) continue;
    row.classList.toggle('is-done', status === 'completed');
    row.classList.toggle('is-started', status === 'started');
    row.classList.toggle('is-next', lesson === all.next);
    const text = row.querySelector('[data-dash-state-text]');
    if (text) text.textContent = status === 'completed' ? 'Done' : status === 'started' ? 'Opened' : '';
  }

  // Each track's bar and line.
  root.querySelectorAll<HTMLElement>('[data-dash-track]').forEach((panel) => {
    const course = panel.dataset.dashTrack;
    const own = summarize(
      lessons.filter((l) => l.course === course),
      progress,
      options,
    );
    const fill = panel.querySelector<HTMLElement>('[data-dash-fill]');
    if (fill) fill.style.width = `${own.percent}%`;
    const line = panel.querySelector<HTMLElement>('[data-dash-track-text]');
    if (line) {
      line.textContent =
        own.done === own.total
          ? `All ${plural(own.total, 'lesson')} done`
          : `${own.done} of ${plural(own.total, 'lesson')} done · ${formatMinutes(own.minutesLeft)} to go`;
    }
  });

  // The "continue" card.
  const next = root.querySelector<HTMLAnchorElement>('[data-dash-next]');
  const started = all.begun;
  if (all.next) {
    const row = rowOf.get(all.next);
    if (next && row) next.href = row.href;
    set('[data-dash-label]', started ? 'Continue where you stopped' : 'Start here');
    set('[data-dash-next-title]', all.next.title);
    set('[data-dash-next-meta]', `Lesson ${row?.dataset.n ?? ''} · ${all.next.minutes} min`);
    set('[data-dash-next-cta]', started ? `Continue: ${shortTitle(all.next.title)}` : 'Start lesson 1');
  } else if (lessons.length) {
    const firstRow = rows[0];
    if (next && firstRow) next.href = firstRow.href;
    set('[data-dash-label]', 'All done');
    set('[data-dash-next-title]', 'You finished every live lesson.');
    set('[data-dash-next-meta]', 'System Design opens next. Until then, any lesson is one search away.');
    set('[data-dash-next-cta]', 'Read again from lesson 1');
  }

  // Recent activity, newest first. Text only: titles go in with textContent.
  const recent = root.querySelector<HTMLElement>('[data-dash-recent]');
  const list = root.querySelector<HTMLElement>('[data-dash-recent-list]');
  if (recent && list && all.recent.length) {
    for (const item of all.recent) {
      const row = rowOf.get(item.lesson);
      if (!row) continue;
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = row.href;
      const title = document.createElement('span');
      title.className = 'recent-title';
      title.textContent = item.lesson.title;
      const what = document.createElement('span');
      what.className = 'recent-what';
      what.textContent = item.status === 'completed' ? 'Finished' : 'Opened';
      const when = document.createElement('span');
      when.className = 'recent-when';
      when.textContent = dayLabel(item.at, now, offsetMinutes);
      a.append(title, what, when);
      li.append(a);
      list.append(li);
    }
    recent.hidden = false;
  }

  // Clearing takes two clicks, so a stray tap does not wipe anything.
  const reset = root.querySelector<HTMLButtonElement>('[data-dash-reset]');
  if (reset) {
    reset.hidden = !started;
    let armed = false;
    reset.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        reset.textContent = 'Click again to clear everything';
        return;
      }
      clearProgress();
      location.reload();
    });
  }
}
