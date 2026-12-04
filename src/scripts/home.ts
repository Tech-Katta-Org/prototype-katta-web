// Every "Start lesson 1" button (the header's, the hero's, the closing one) becomes "Continue: <lesson>" when this
// device has read something. A button's label is its `.cta-long` (or `[data-cta-label]`) text, plus an optional
// `.cta-short` for phones.
import { shortTitle } from '../lib/text';
import { lastLesson } from './client';

const buttons = document.querySelectorAll<HTMLAnchorElement>('[data-home-continue]');
const last = lastLesson();
const valid = last && /^[a-z0-9-]+$/.test(last.course) && /^[a-z0-9-]+$/.test(last.lesson);
// On the lesson being read, "Continue" would point at this same page: keep "Start lesson 1".
const here = valid && location.pathname === `/courses/${last.course}/lessons/${last.lesson}`;
if (last && valid && !here) {
  const label = last.title ? `Continue: ${shortTitle(last.title)}` : 'Continue reading';
  for (const cta of buttons) {
    cta.href = `/courses/${last.course}/lessons/${last.lesson}`;
    const long = cta.querySelector('.cta-long, [data-cta-label]') ?? cta;
    long.textContent = label;
    const short = cta.querySelector('.cta-short');
    if (short) short.textContent = 'Continue';
  }
}
