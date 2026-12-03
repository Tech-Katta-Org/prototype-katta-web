// Course page: ticks for finished lessons and a "Continue" button for signed-in readers;
// for everyone else, "Continue" points at the last lesson opened on this device.
import { currentUser, getProgress, lastLesson } from './client';

const page = document.querySelector<HTMLElement>('[data-course-page]');
const course = page?.dataset.course ?? '';
const cta = document.querySelector<HTMLAnchorElement>('[data-continue]');
const summary = document.querySelector<HTMLElement>('[data-progress-summary]');
const rows = [...document.querySelectorAll<HTMLAnchorElement>('[data-lesson-row]')];

function continueTo(slug: string, label: string) {
  const row = rows.find((r) => r.dataset.lessonRow === slug);
  if (cta && row) {
    cta.href = row.href;
    cta.textContent = label;
  }
}

void (async () => {
  if (!course) return;
  const last = lastLesson();
  if (last && last.course === course) continueTo(last.lesson, 'Continue reading');

  const user = await currentUser();
  if (!user) return;
  let progress: Map<string, string>;
  try {
    progress = await getProgress(course);
  } catch {
    return;
  }
  let done = 0;
  for (const row of rows) {
    const isDone = progress.get(row.dataset.lessonRow ?? '') === 'completed';
    row.classList.toggle('is-done', isDone);
    if (isDone) {
      done += 1;
      row.querySelector('.lesson-n')?.replaceChildren('✓');
      const label = document.createElement('span');
      label.className = 'visually-hidden';
      label.textContent = ' (done)';
      row.querySelector('.lesson-title')?.append(label);
    }
  }
  if (summary) summary.textContent = `${done} of ${rows.length} lessons done.`;
  const nextRow = rows.find((r) => progress.get(r.dataset.lessonRow ?? '') !== 'completed');
  if (done === 0) return;
  if (nextRow) continueTo(nextRow.dataset.lessonRow ?? '', 'Continue');
  else if (cta && rows[0]) {
    cta.href = rows[0].href;
    cta.textContent = 'Read again from lesson 1';
  }
})();
