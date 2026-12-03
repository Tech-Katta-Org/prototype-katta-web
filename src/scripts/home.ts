// Home: "Start with lesson 1" becomes "Continue: <lesson>" when this device has read something.
import { lastLesson } from './client';

const cta = document.querySelector<HTMLAnchorElement>('[data-home-continue]');
const last = lastLesson();
if (cta && last && /^[a-z0-9-]+$/.test(last.course) && /^[a-z0-9-]+$/.test(last.lesson)) {
  cta.href = `/courses/${last.course}/lessons/${last.lesson}`;
  cta.textContent = last.title ? `Continue: ${last.title}` : 'Continue reading';
}
