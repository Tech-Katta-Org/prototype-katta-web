import type { APIRoute } from 'astro';
import { courseUrl, getReadableCourses, getSitemap, lessonUrl } from '../lib/api';

const xmlEscape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Built once per deploy from GET /v1/sitemap.
export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://tech.katta.cc');
  // Only courses the site builds pages for, so the sitemap never lists a 404.
  const [{ courses: listed }, readable] = await Promise.all([getSitemap(), getReadableCourses()]);
  const built = new Set(readable.map((c) => c.slug));
  const courses = listed.filter((c) => built.has(c.slug));
  const urls = [
    `<url><loc>${xmlEscape(new URL('/', base).href)}</loc></url>`,
    ...courses.flatMap((c) => [
      `<url><loc>${xmlEscape(new URL(courseUrl(c.slug), base).href)}</loc><lastmod>${xmlEscape(c.updatedAt)}</lastmod></url>`,
      ...c.lessons.map(
        (l) =>
          `<url><loc>${xmlEscape(new URL(lessonUrl(c.slug, l.slug), base).href)}</loc><lastmod>${xmlEscape(l.updatedAt)}</lastmod></url>`,
      ),
    ]),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
