// Build-time reads of the public API (docs/api.md in tech-katta-api). Every response is fetched
// once per build and kept in memory, so pages that share data (a course and its lessons) do not
// fetch it again.
import { API_URL } from './config';

export interface CourseSummary {
  slug: string;
  title: string;
  summary: string;
  status: 'open' | 'coming_soon';
  lessonCount: number;
}

export interface LessonListItem {
  slug: string;
  title: string;
  summary: string;
  isFree: boolean;
  readingMinutes: number;
}

export interface Module {
  position: number;
  slug: string;
  title: string;
  summary: string;
  lessons: LessonListItem[];
}

export interface CourseDetail {
  course: Omit<CourseSummary, 'lessonCount'>;
  modules: Module[];
}

export type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; level: 2 | 3 | 4; id: string; text: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'callout'; kind: 'note' | 'tip' | 'warning'; text: string }
  | { type: 'image'; src: string; alt: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: string; [key: string]: unknown };

export interface Heading {
  id: string;
  text: string;
  level: number;
}

export interface LessonDetail {
  course: string;
  module: { position: number; slug: string; title: string };
  lesson: {
    slug: string;
    title: string;
    summary: string;
    isFree: boolean;
    locked: boolean;
    readingMinutes: number;
    headings: Heading[];
    body: string | null;
    blocks: Block[];
    publishedAt: string;
    updatedAt: string;
  };
  previous: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}

export interface LatestItem {
  course: { slug: string; title: string };
  lesson: { slug: string; title: string; summary: string; readingMinutes: number; publishedAt: string };
}

export interface SitemapData {
  courses: { slug: string; updatedAt: string; lessons: { slug: string; updatedAt: string }[] }[];
}

const cache = new Map<string, Promise<unknown>>();

const RETRY_DELAYS_MS = [1000, 4000];

// One GET per path per build. A server error or network failure is retried twice (a brief blip at
// Cloudflare or the API should not fail a deploy); after that the build fails, so a broken API never
// ships empty pages. 4xx answers are not retried.
export function getJson<T>(path: string, fetchImpl: typeof fetch = fetch, delays = RETRY_DELAYS_MS): Promise<T> {
  let hit = cache.get(path);
  if (!hit) {
    hit = (async () => {
      for (let attempt = 0; ; attempt++) {
        const res = await fetchImpl(`${API_URL}${path}`, { headers: { accept: 'application/json' } }).catch(
          (e: unknown) => e as Error,
        );
        if (res instanceof Response && res.ok) return res.json();
        const reason = res instanceof Response ? `answered ${res.status}` : `failed: ${res.message}`;
        const retryable = !(res instanceof Response) || res.status >= 500;
        if (!retryable || attempt >= delays.length) throw new Error(`GET ${path} ${reason}`);
        await new Promise((r) => setTimeout(r, delays[attempt]));
      }
    })();
    // Do not keep a failure: a later caller (or a retry in dev) tries again.
    hit.catch(() => cache.delete(path));
    cache.set(path, hit);
  }
  return hit as Promise<T>;
}

export const getCourses = () => getJson<{ courses: CourseSummary[] }>('/v1/courses').then((r) => r.courses);
export const getCourse = (course: string) => getJson<CourseDetail>(`/v1/courses/${encodeURIComponent(course)}`);
export const getLesson = (course: string, lesson: string) =>
  getJson<LessonDetail>(`/v1/courses/${encodeURIComponent(course)}/lessons/${encodeURIComponent(lesson)}`);
export const getLatest = (limit: number) =>
  getJson<{ lessons: LatestItem[] }>(`/v1/lessons/latest?limit=${limit}`).then((r) => r.lessons);
export const getSitemap = () => getJson<SitemapData>('/v1/sitemap');

// Runs fn over items with at most `limit` running at once, keeping the input order.
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(Math.max(1, limit), items.length) }, worker));
  return out;
}

export const courseUrl = (course: string) => `/courses/${course}`;
export const lessonUrl = (course: string, lesson: string) => `/courses/${course}/lessons/${lesson}`;

// Open courses with at least one published lesson, in the API's order.
export async function getReadableCourses(): Promise<CourseSummary[]> {
  return (await getCourses()).filter((c) => c.status === 'open' && c.lessonCount > 0);
}

export function totalMinutes(detail: CourseDetail): number {
  return detail.modules.reduce((sum, m) => sum + m.lessons.reduce((s, l) => s + l.readingMinutes, 0), 0);
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function countLessons(detail: CourseDetail): number {
  return detail.modules.reduce((n, m) => n + m.lessons.length, 0);
}

/** Every lesson of a course by slug, with its number (1 for the first lesson of the first module, and so on). */
export function lessonsBySlug(detail: CourseDetail): Map<string, { lesson: LessonListItem; number: number }> {
  const out = new Map<string, { lesson: LessonListItem; number: number }>();
  let number = 0;
  for (const m of detail.modules) {
    for (const lesson of m.lessons) out.set(lesson.slug, { lesson, number: ++number });
  }
  return out;
}
