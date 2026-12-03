// Search results as DOM, shared by the search page and the Ctrl/Cmd K palette. Text from the API is set with
// textContent, and the snippet keeps only <mark> (safeSnippet), so nothing else from the API reaches the page.
import { safeSnippet } from '../lib/snippet';
import { API } from './client';

export interface Result {
  courseSlug: string;
  lessonSlug: string;
  title: string;
  snippet: string;
}

const slug = /^[a-z0-9-]+$/;

export async function searchLessons(q: string, signal?: AbortSignal): Promise<Result[] | null> {
  const res = await fetch(`${API}/v1/search?q=${encodeURIComponent(q)}`, { signal }).catch(() => null);
  if (!res || !res.ok) return null;
  const data = (await res.json().catch(() => null)) as { results?: unknown } | null;
  if (!data || !Array.isArray(data.results)) return null;
  return (data.results as Result[]).filter((r) => slug.test(r.courseSlug) && slug.test(r.lessonSlug));
}

export function resultItem(r: Result): HTMLLIElement {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = `/courses/${r.courseSlug}/lessons/${r.lessonSlug}`;
  const title = document.createElement('span');
  title.className = 'r-title';
  title.textContent = r.title.replace(/[*_`]/g, '');
  const snip = document.createElement('span');
  snip.className = 'r-snippet';
  snip.innerHTML = safeSnippet(r.snippet);
  a.append(title, snip);
  li.append(a);
  return li;
}

export function countText(q: string, n: number): string {
  return n ? `${n} ${n === 1 ? 'lesson' : 'lessons'}` : `Nothing found for “${q}”`;
}
