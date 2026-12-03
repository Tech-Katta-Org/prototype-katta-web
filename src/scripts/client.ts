// Browser-side helpers for the signed-in features. Public endpoints are called without credentials
// (they answer with CORS "*"); /v1/auth and /v1/me are called with the session cookie.

export const API: string = document.documentElement.dataset.api ?? 'https://api-v2.katta.cc';

export interface User {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
}

export type ProgressStatus = 'started' | 'completed';

// Who is signed in, asked once per page and shared by every script on it.
// The answer is also kept for this tab for a few minutes, so moving between lessons does not
// ask the API again each time. Signing in or out clears it.
const USER_KEY = 'tk-user';
const USER_TTL_MS = 5 * 60 * 1000;
let userPromise: Promise<User | null> | null = null;

function readCachedUser(): { user: User | null } | null {
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at: number; user: User | null };
    if (Date.now() - parsed.at > USER_TTL_MS) return null;
    return { user: parsed.user };
  } catch {
    return null;
  }
}

function writeCachedUser(user: User | null) {
  try {
    sessionStorage.setItem(USER_KEY, JSON.stringify({ at: Date.now(), user }));
  } catch {
    // Storage can be unavailable (private mode); the next page simply asks again.
  }
}

export function forgetUser() {
  userPromise = null;
  try {
    sessionStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

export function currentUser(): Promise<User | null> {
  if (userPromise) return userPromise;
  const cached = readCachedUser();
  if (cached) {
    userPromise = Promise.resolve(cached.user);
    return userPromise;
  }
  userPromise = fetch(`${API}/v1/me`, { credentials: 'include' })
    .then(async (res) => {
      // Only a definite answer is remembered: 200 (signed in) or 401 (signed out).
      if (res.status === 401) {
        writeCachedUser(null);
        return null;
      }
      if (!res.ok) return null;
      const user = ((await res.json()) as { user: User }).user;
      writeCachedUser(user);
      return user;
    })
    .catch(() => null);
  return userPromise;
}

export function signIn() {
  forgetUser();
  const url = new URL(location.href);
  url.searchParams.delete('auth_error');
  location.assign(`${API}/v1/auth/google/start?returnTo=${encodeURIComponent(url.href)}`);
}

export async function signOut() {
  await fetch(`${API}/v1/auth/logout`, { method: 'POST', credentials: 'include' }).catch(() => undefined);
  forgetUser();
}

export async function getProgress(course: string): Promise<Map<string, ProgressStatus>> {
  const res = await fetch(`${API}/v1/me/progress?course=${encodeURIComponent(course)}`, { credentials: 'include' });
  if (!res.ok) throw new Error(`progress ${res.status}`);
  const body = (await res.json()) as { lessons: { lesson: string; status: ProgressStatus }[] };
  return new Map(body.lessons.map((l) => [l.lesson, l.status]));
}

export async function setProgress(course: string, lesson: string, status: ProgressStatus): Promise<boolean> {
  const res = await fetch(`${API}/v1/me/progress/${encodeURIComponent(course)}/${encodeURIComponent(lesson)}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  }).catch(() => null);
  return !!res?.ok;
}

// The last lesson this browser opened, for "Continue reading". Kept on this device only.
const LAST_KEY = 'tk-last-lesson';
export interface LastLesson {
  course: string;
  lesson: string;
  title: string;
}

export function rememberLastLesson(last: LastLesson) {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify(last));
  } catch {
    // ignore
  }
}

export function lastLesson(): LastLesson | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<LastLesson>;
    return typeof v.course === 'string' && typeof v.lesson === 'string' && typeof v.title === 'string'
      ? { course: v.course, lesson: v.lesson, title: v.title }
      : null;
  } catch {
    return null;
  }
}

export function showNotice(text: string, ms = 5000) {
  const el = document.createElement('div');
  el.className = 'notice';
  el.setAttribute('role', 'status');
  el.textContent = text;
  document.body.append(el);
  setTimeout(() => el.remove(), ms);
}
