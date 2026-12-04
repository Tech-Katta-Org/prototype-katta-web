// The dashboard, filled in from the progress kept on this device (scripts/client.ts). The page lists every live
// lesson; this marks each one done, started or next, fills the numbers, the top bar's ring, the sidebar's tracks and
// the "continue" card, lists recent activity, marks the section in view in the sidebar, and clears progress on
// request. The sums are in lib/dashboard.ts.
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

  // The top bar: today's date and the overall ring.
  const today = root.querySelector<HTMLElement>('[data-dash-today]');
  if (today) {
    today.textContent = new Date(now).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    today.hidden = false;
  }
  const ring = root.querySelector<HTMLElement>('[data-dash-ring]');
  const percent = all.percent;
  if (ring) {
    ring.hidden = false;
    ring.style.setProperty('--p', String(percent));
    ring.setAttribute('aria-label', `${percent}% done: ${all.done} of ${plural(all.total, 'lesson')}`);
  }
  set('[data-dash-percent]', `${percent}%`);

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

  // Each track's bar and line, on the page and in the sidebar (which sits outside the page's root).
  root.querySelectorAll<HTMLElement>('[data-dash-track]').forEach((panel) => {
    const course = panel.dataset.dashTrack ?? '';
    const own = summarize(
      lessons.filter((l) => l.course === course),
      progress,
      options,
    );
    const sideFill = document.querySelector<HTMLElement>(`[data-dash-side-fill="${CSS.escape(course)}"]`);
    if (sideFill) sideFill.style.width = `${own.percent}%`;
    const sideCount = document.querySelector<HTMLElement>(`[data-dash-side-count="${CSS.escape(course)}"]`);
    if (sideCount) {
      // "3/12" for the eye, "3 of 12 lessons done" for screen readers.
      const short = document.createElement('span');
      short.setAttribute('aria-hidden', 'true');
      short.textContent = `${own.done}/${own.total}`;
      const full = document.createElement('span');
      full.className = 'visually-hidden';
      full.textContent = `${own.done} of ${plural(own.total, 'lesson')} done`;
      sideCount.replaceChildren(short, full);
    }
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
  const empty = root.querySelector<HTMLElement>('[data-dash-recent-empty]');
  const list = root.querySelector<HTMLElement>('[data-dash-recent-list]');
  if (empty && list) {
    empty.textContent = 'Nothing yet. The lessons you open or finish show up here.';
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
    // Shown only now, so a reader with history is never told there is none while the script has not run.
    list.hidden = !list.children.length;
    empty.hidden = !list.hidden;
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

// The sidebar marks the section in view. On wide screens the top bar is sticky: its height is kept in --dash-bar-h, so
// a link from the sidebar lands below it.
//
// The section in view is the last one, in reading order, whose top has crossed a line just under the header. When
// the side column (recent activity, coming next) sits beside the lessons, its sections start level with them, so
// only a click on their link marks them; the mark holds until the reader scrolls by hand.
const bar = document.querySelector<HTMLElement>('.dash-bar');
const sections = [...document.querySelectorAll<HTMLElement>('[data-dash-section]')];
const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-dash-nav]')];
if (bar && sections.length && links.length) {
  const wide = matchMedia('(min-width: 1024px)');
  const measure = () => document.documentElement.style.setProperty('--dash-bar-h', `${bar.offsetHeight}px`);
  new ResizeObserver(measure).observe(bar);

  const main = document.querySelector<HTMLElement>('.dash-main');
  const side = document.querySelector<HTMLElement>('.dash-side');
  let pinned: string | undefined;
  for (const a of links) a.addEventListener('click', () => (pinned = a.dataset.dashNav));
  // Opened at a section (/dashboard#soon), or back and forward between them: that section is the one in view.
  const pinHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    pinned = links.some((a) => a.dataset.dashNav === id) ? id : undefined;
  };
  pinHash();
  addEventListener('hashchange', () => {
    pinHash();
    onScroll();
  });
  const unpin = () => (pinned = undefined);
  addEventListener('wheel', unpin, { passive: true });
  addEventListener('touchstart', unpin, { passive: true });
  addEventListener('keydown', unpin);
  // A press anywhere but the sidebar (the scrollbar, the page, a mouse's back button): the reader is moving on. Not
  // popstate: following a link to a section fires it too.
  addEventListener('pointerdown', (e) => {
    if (!(e.target instanceof Element && e.target.closest('[data-side]'))) unpin();
  });

  let queued = false;
  const mark = () => {
    queued = false;
    const header = document.querySelector<HTMLElement>('.top')?.offsetHeight ?? 0;
    const line = header + (wide.matches ? bar.offsetHeight : 0) + 24;
    const beside = !!main && !!side && side.getBoundingClientRect().left >= main.getBoundingClientRect().right;
    const flow = beside && side ? sections.filter((s) => !side.contains(s)) : sections;
    let current = flow[0];
    for (const s of flow) if (s.getBoundingClientRect().top <= line) current = s;
    // Scrolled to the very bottom, the last sections may never reach the line: the last one counts. Not on a page
    // that fits the window, where nothing has been scrolled.
    const html = document.documentElement;
    if (scrollY > 0 && innerHeight + scrollY >= html.scrollHeight - 2) current = flow[flow.length - 1];
    const held = pinned ? sections.find((s) => s.id === pinned) : undefined;
    if (held) {
      const r = held.getBoundingClientRect();
      if (r.bottom > line && r.top < innerHeight) current = held;
    }
    for (const a of links) {
      if (a.dataset.dashNav === current?.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  };
  const onScroll = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(mark);
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  mark();
}
