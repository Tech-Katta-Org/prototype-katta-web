// Course page, from the progress kept on this device: "Done" and "Up next" on the lessons, a progress bar, and a
// "Continue" button that points at the next lesson (or the last one opened, before anything is done).
import { shortTitle } from '../lib/text';
import { getProgress, lastLesson } from './client';

const page = document.querySelector<HTMLElement>('[data-course]');
const course = page?.dataset.course ?? '';
const cta = document.querySelector<HTMLAnchorElement>('[data-continue]');
const rows = [...document.querySelectorAll<HTMLAnchorElement>('[data-lesson-row]')];
const box = document.querySelector<HTMLElement>('[data-progress]');
const fill = document.querySelector<HTMLElement>('[data-progress-fill]');
const text = document.querySelector<HTMLElement>('[data-progress-text]');

function continueTo(row: HTMLAnchorElement | undefined, label: string) {
  if (!cta || !row) return;
  cta.href = row.href;
  (cta.querySelector('[data-cta-label]') ?? cta).textContent = label;
}

const titleOf = (row: HTMLAnchorElement) => shortTitle(row.querySelector('.row-title')?.textContent ?? '');
const show = (row: HTMLElement, selector: string) => {
  const el = row.querySelector<HTMLElement>(selector);
  if (el) el.hidden = false;
};

if (course) {
  const last = lastLesson();
  if (last && last.course === course) {
    const row = rows.find((r) => r.dataset.lessonRow === last.lesson);
    continueTo(row, last.title ? `Continue: ${shortTitle(last.title)}` : 'Continue reading');
  }

  const progress = getProgress(course);
  let done = 0;
  for (const row of rows) {
    if (progress.get(row.dataset.lessonRow ?? '') === 'completed') {
      done += 1;
      row.classList.add('is-done');
      show(row, '.row-done');
    }
  }
  const nextRow = rows.find((r) => !r.classList.contains('is-done'));
  if (nextRow) show(nextRow, '.row-next');
  if (box && fill && text && rows.length) {
    box.hidden = false;
    fill.style.width = `${Math.round((done / rows.length) * 100)}%`;
    text.textContent = `${done} of ${rows.length} done`;
  }
  if (done > 0) {
    if (nextRow) continueTo(nextRow, `Continue: ${titleOf(nextRow)}`);
    else continueTo(rows[0], 'Read again from lesson 1');
  }
}
