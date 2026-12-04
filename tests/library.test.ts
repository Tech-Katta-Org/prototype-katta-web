import { describe, expect, it } from 'vitest';
import type { CourseSummary } from '../src/lib/api';
import { COURSE_SLUG, GROUPS, LIBRARY, liveCourseSlugs, resolveTracks, type Track } from '../src/lib/library';

const api = (over: Partial<CourseSummary> & { slug: string }): CourseSummary => ({
  title: over.slug,
  summary: '',
  status: 'open',
  lessonCount: 23,
  ...over,
});

describe('the library', () => {
  it('has unique titles and only known groups, each with at least one track', () => {
    const titles = LIBRARY.map((t) => t.title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const t of LIBRARY) expect(GROUPS, t.title).toContain(t.group);
    for (const g of GROUPS) expect(LIBRARY.filter((t) => t.group === g).length, g).toBeGreaterThan(0);
  });

  it('has a title and one line for every track, and promises no date', () => {
    for (const t of LIBRARY) {
      expect(t.title.length, t.title).toBeGreaterThan(0);
      expect(t.line.length, t.title).toBeGreaterThan(10);
      expect(`${t.title} ${t.line}`, t.title).not.toMatch(/\b(20\d\d|soon|q[1-4])\b/i);
    }
  });

  it('has Foundations live and everything else coming soon', () => {
    expect(liveCourseSlugs()).toEqual([COURSE_SLUG]);
    expect(LIBRARY.filter((t) => t.status === 'soon').length).toBe(LIBRARY.length - 1);
  });

  it('names the tracks the owner listed', () => {
    const titles = LIBRARY.map((t) => t.title);
    for (const title of [
      'Software Engineering Foundations',
      'System Design',
      'AI Engineering',
      'Inference Engineering',
      'AI Research',
      'ML Maths',
      'LLM Training',
      'LLM Fine-tuning',
      'Reinforcement Learning',
      'Diffusion Models',
      'AI Agents',
      'AI Safety and Security',
      'Forward-Deployed Engineering',
      'Robotics',
      'Build a Robot Arm',
    ]) {
      expect(titles).toContain(title);
    }
    expect(LIBRARY).toHaveLength(15);
  });
});

describe('resolveTracks', () => {
  const courses = [api({ slug: COURSE_SLUG, lessonCount: 23 })];

  it('adds the lesson count to every live track from the API', () => {
    const live = resolveTracks(LIBRARY, courses).filter((t) => t.live);
    expect(live.map((t) => t.live)).toEqual([{ slug: COURSE_SLUG, lessons: 23 }]);
  });

  it('finds every live slug in the API data, or throws', () => {
    for (const slug of liveCourseSlugs()) expect(courses.map((c) => c.slug)).toContain(slug);
    expect(() => resolveTracks(LIBRARY, [])).toThrow(/no open course "foundations"/);
    expect(() => resolveTracks(LIBRARY, [api({ slug: COURSE_SLUG, status: 'coming_soon' })])).toThrow();
    expect(() => resolveTracks(LIBRARY, [api({ slug: COURSE_SLUG, lessonCount: 0 })])).toThrow();
  });

  it('takes the title and summary of a coming-soon track from the API when it lists one', () => {
    const listed = api({
      slug: 'system-design',
      title: 'System Design 101',
      summary: 'From the API.',
      status: 'coming_soon',
    });
    const sd = resolveTracks(LIBRARY, [...courses, listed]).find((t) => t.group === 'Foundations' && !t.live);
    expect(sd?.title).toBe('System Design 101');
    expect(sd?.line).toBe('From the API.');
  });

  it('keeps its own words for a coming-soon track the API does not list', () => {
    const sd = resolveTracks(LIBRARY, courses).find((t) => t.title === 'System Design');
    expect(sd?.line).toMatch(/many users/);
    expect(sd?.live).toBeUndefined();
  });

  it('does not make a coming-soon track live, even if the API calls its course open', () => {
    const track: Track = {
      title: 'X',
      line: 'A line about X.',
      group: 'AI',
      glyph: 'spark',
      status: 'soon',
      course: 'x',
    };
    expect(resolveTracks([track], [api({ slug: 'x' })])[0].live).toBeUndefined();
  });
});
