// Search page (also the no-JavaScript fallback of the palette): reads ?q= and lists the results.
import { countText, resultItem, searchLessons } from './results';

const input = document.querySelector<HTMLInputElement>('#q');
const list = document.querySelector<HTMLOListElement>('[data-results]');
const status = document.querySelector<HTMLElement>('[data-search-status]');

async function run(q: string) {
  if (!list || !status) return;
  list.replaceChildren();
  if (q.length < 2) {
    status.textContent = q ? 'Type at least 2 characters.' : '';
    return;
  }
  status.textContent = 'Searching…';
  const results = await searchLessons(q);
  if (!results) {
    status.textContent = 'Search is not working right now. Please try again.';
    return;
  }
  status.textContent = `${countText(q, results.length)}.`;
  list.append(...results.map(resultItem));
}

const q = (new URLSearchParams(location.search).get('q') ?? '').trim().slice(0, 100);
if (input) input.value = q;
void run(q);
