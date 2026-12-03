// Home: "Start with lesson 1" becomes "Continue: <lesson>" when this device has read something.
// There is one such button in the hero and one in the closing call to action.
import { lastLesson } from './client';

const buttons = document.querySelectorAll<HTMLAnchorElement>('[data-home-continue]');
const last = lastLesson();
if (last && /^[a-z0-9-]+$/.test(last.course) && /^[a-z0-9-]+$/.test(last.lesson)) {
  for (const cta of buttons) {
    cta.href = `/courses/${last.course}/lessons/${last.lesson}`;
    cta.textContent = last.title ? `Continue: ${last.title}` : 'Continue reading';
  }
}
