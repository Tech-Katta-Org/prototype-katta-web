// Search page: reads ?q=, asks GET /v1/search and lists the results.
import { safeSnippet } from '../lib/snippet';
import { API } from './client';

interface Result {
  courseSlug: string;
  lessonSlug: string;
  title: string;
  snippet: string;
}

const input = document.querySelector<HTMLInputElement>('#q');
const list = document.querySelector<HTMLOListElement>('[data-results]');
const status = document.querySelector<HTMLElement>('[data-search-status]');

const slug = /^[a-z0-9-]+$/;

async function run(q: string) {
  if (!list || !status) return;
  list.replaceChildren();
  if (q.length < 2) {
    status.textContent = q ? 'Type at least 2 characters.' : '';
    return;
  }
  status.textContent = 'Searching…';
  const res = await fetch(`${API}/v1/search?q=${encodeURIComponent(q)}`).catch(() => null);
  if (!res || !res.ok) {
    status.textContent = 'Search is not working right now. Please try again.';
    return;
  }
  const { results } = (await res.json()) as { results: Result[] };
  status.textContent = results.length
    ? `${results.length} ${results.length === 1 ? 'lesson' : 'lessons'} found.`
    : `Nothing found for “${q}”.`;
  for (const r of results) {
    if (!slug.test(r.courseSlug) || !slug.test(r.lessonSlug)) continue;
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `/courses/${r.courseSlug}/lessons/${r.lessonSlug}`;
    const title = document.createElement('span');
    title.className = 'result-title';
    title.textContent = r.title.replace(/[*_`]/g, '');
    const snip = document.createElement('span');
    snip.className = 'result-snippet';
    snip.innerHTML = safeSnippet(r.snippet);
    a.append(title, snip);
    li.append(a);
    list.append(li);
  }
}

const q = (new URLSearchParams(location.search).get('q') ?? '').trim().slice(0, 100);
if (input) input.value = q;
void run(q);
